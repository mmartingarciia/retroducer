#include "DeviceApi.h"

#include <ArduinoJson.h>

namespace {
constexpr int OK_CREATED = 201;
constexpr int OK_DELETED = 204;
constexpr int BAD_NAME = 400;
constexpr int BUSY = 409;
constexpr int CARD_ERROR = 500;
constexpr int CLOSED = 503;
constexpr int NO_SPACE = 507;

constexpr char ALBUM_INFO[] = "album.json";
}  // namespace

void DeviceApi::open() {
    const std::lock_guard<std::mutex> lock(mutex);
    descriptions.clear();
    lastAlbum.clear();
    for (const Album& album : library.albums()) describe(album.folder);
    readSpace();  // the first time it counts the whole card, which takes longer than a request can wait
    isOpen = true;
}

void DeviceApi::close() {
    const std::lock_guard<std::mutex> lock(mutex);
    isOpen = false;
    incoming.reset();
    descriptions.clear();
}

std::string DeviceApi::status() {
    const Space space = readSpace();
    JsonDocument json;
    json["id"] = deviceId;
    json["freeBytes"] = space.freeBytes;
    json["totalBytes"] = space.totalBytes;
    std::string text;
    serializeJson(json, text);
    return text;
}

std::string DeviceApi::albums() {
    const std::lock_guard<std::mutex> lock(mutex);
    std::string text = "[";
    if (isOpen) {
        for (const Album& album : library.albums()) {
            if (text.size() > 1) text += ',';
            text += descriptions[album.folder];
        }
    }
    return text + ']';
}

int DeviceApi::startFile(Sender sender, const std::string& folder, const std::string& name, uint64_t length) {
    if (!Library::isSafeName(folder) || !Library::isSafeName(name)) return BAD_NAME;
    const std::lock_guard<std::mutex> lock(mutex);
    if (!isOpen) return CLOSED;
    if (incoming) return BUSY;
    if (length > readSpace().freeBytes) return NO_SPACE;

    auto next = std::make_unique<Incoming>(library, folder, name);
    if (!next->upload.isOpen()) return CARD_ERROR;
    next->sender = sender;
    next->folder = folder;
    next->isAlbumInfo = name == ALBUM_INFO;
    next->missingBytes = length;
    incoming = std::move(next);
    return OK_CREATED;
}

void DeviceApi::receive(Sender sender, const uint8_t* data, size_t length) {
    const std::lock_guard<std::mutex> lock(mutex);
    if (!incoming || incoming->sender != sender || incoming->failed) return;
    if (length > incoming->missingBytes || !incoming->upload.write(data, length)) {
        incoming->failed = true;
        return;
    }
    incoming->missingBytes -= length;
}

int DeviceApi::finishFile(Sender sender) {
    const std::lock_guard<std::mutex> lock(mutex);
    if (!incoming || incoming->sender != sender) return CLOSED;
    const std::unique_ptr<Incoming> file = std::move(incoming);
    if (file->failed || file->missingBytes || !file->upload.finish()) return CARD_ERROR;
    if (file->isAlbumInfo) {
        library.refresh(file->folder);
        describe(file->folder);
        const int position = library.find(file->folder);
        if (position >= 0) lastAlbum = library.albums()[position].title;
    }
    return OK_CREATED;
}

void DeviceApi::cancelFile(Sender sender) {
    const std::lock_guard<std::mutex> lock(mutex);
    if (incoming && incoming->sender == sender) incoming.reset();
}

int DeviceApi::removeAlbum(const std::string& folder) {
    if (!Library::isSafeName(folder)) return BAD_NAME;
    const std::lock_guard<std::mutex> lock(mutex);
    if (!isOpen) return CLOSED;
    if (incoming && incoming->folder == folder) return BUSY;
    descriptions.erase(folder);
    return library.remove(folder) ? OK_DELETED : CARD_ERROR;
}

void DeviceApi::readNews(News& news) {
    const std::unique_lock<std::mutex> lock(mutex, std::try_to_lock);
    if (lock) news = {incoming != nullptr, lastAlbum};
}

void DeviceApi::describe(const std::string& folder) {
    const int position = library.find(folder);
    if (position < 0) return;
    const Album& album = library.albums()[position];
    JsonDocument json;
    json["id"] = library.readId(album);
    json["title"] = album.title;
    json["artist"] = album.artist;
    json["trackCount"] = album.trackCount;
    json["sizeBytes"] = library.sizeBytes(album);
    std::string& text = descriptions[folder];
    text.clear();
    serializeJson(json, text);
}
