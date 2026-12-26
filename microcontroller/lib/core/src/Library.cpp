#include "Library.h"

#include <ArduinoJson.h>
#include <dirent.h>
#include <sys/stat.h>
#include <unistd.h>

#include <algorithm>
#include <cctype>
#include <cstdio>
#include <memory>

#include "SortKey.h"

namespace {
constexpr char INFO_FILE[] = "/album.json";

struct CloseFile {
    void operator()(FILE* file) const { fclose(file); }
};
using File = std::unique_ptr<FILE, CloseFile>;

/** Lets ArduinoJson read from a file. */
struct JsonFile {
    FILE* file;
    int read() { return fgetc(file); }
    size_t readBytes(char* buffer, size_t length) { return fread(buffer, 1, length, file); }
};

File openInfo(const std::string& folderPath) {
    return File(fopen((folderPath + INFO_FILE).c_str(), "rb"));
}

/** Reads the album's own fields, without loading its tracks. */
bool readInfo(FILE* file, JsonDocument& info) {
    JsonDocument filter;
    filter["id"] = filter["title"] = filter["artist"] = true;
    JsonFile json{file};
    return !deserializeJson(info, json, DeserializationOption::Filter(filter)) && info["title"].is<const char*>();
}

/** Moves to just after the text. Quotes inside a JSON string are escaped, so titles cannot match. */
bool skipPast(FILE* file, const char* text) {
    const char* next = text;
    for (int c; (c = fgetc(file)) != EOF;) {
        if (c != *next) next = text;
        if (c == *next) next++;
        if (!*next) return true;
    }
    return false;
}

/** Where each track starts. Empty if the list is cut. */
std::vector<uint32_t> findTracks(FILE* file) {
    rewind(file);
    std::vector<uint32_t> offsets;
    if (!skipPast(file, "\"tracks\":[")) return {};

    int depth = 0;
    bool inText = false;
    for (int c; (c = fgetc(file)) != EOF;) {
        if (inText) {
            if (c == '\\') fgetc(file);
            else if (c == '"') inText = false;
        } else if (c == '"') {
            inText = true;
        } else if (c == '{') {
            if (depth++ == 0) offsets.push_back(ftell(file) - 1);
        } else if (c == '}') {
            depth--;
        } else if (c == ']' && depth == 0) {
            return offsets;
        }
    }
    return {};
}

/** Calls `use` with the name of everything inside the folder. */
template <typename Use>
void forEachEntry(const std::string& path, Use use) {
    DIR* dir = opendir(path.c_str());
    if (!dir) return;
    while (const dirent* entry = readdir(dir)) {
        const std::string name = entry->d_name;
        if (name != "." && name != "..") use(name);
    }
    closedir(dir);
}

bool goesBefore(const Album& a, const Album& b) {
    if (const int byArtist = compareNames(a.artist, b.artist)) return byArtist < 0;
    if (const int byTitle = compareNames(a.title, b.title)) return byTitle < 0;
    return a.folder < b.folder;  // so two editions with the same name keep their order
}
}  // namespace

void Library::load() {
    list.clear();
    forEachEntry(musicPath, [this](const std::string& folder) {
        Album album;
        if (readAlbum(folder, album)) list.push_back(std::move(album));
    });
    std::sort(list.begin(), list.end(), goesBefore);
}

void Library::refresh(const std::string& folder) {
    forget(folder);
    Album album;
    if (!readAlbum(folder, album)) return;
    list.insert(std::upper_bound(list.begin(), list.end(), album, goesBefore), std::move(album));
}

bool Library::readAlbum(const std::string& folder, Album& album) const {
    const File file = openInfo(pathOf(folder));
    JsonDocument info;
    if (!file || !readInfo(file.get(), info)) return false;
    const size_t trackCount = findTracks(file.get()).size();
    if (!trackCount) return false;
    album = {folder, info["title"].as<std::string>(), info["artist"] | "", static_cast<uint16_t>(trackCount)};
    return true;
}

void Library::forget(const std::string& folder) {
    const int position = find(folder);
    if (position >= 0) list.erase(list.begin() + position);
}

int Library::find(const std::string& folder) const {
    const auto found = std::find_if(list.begin(), list.end(), [&](const Album& a) { return a.folder == folder; });
    return found == list.end() ? -1 : found - list.begin();
}

std::string Library::readId(const Album& album) const {
    const File file = openInfo(pathOf(album.folder));
    JsonDocument info;
    if (!file || !readInfo(file.get(), info)) return "";
    return info["id"] | "";
}

uint64_t Library::sizeBytes(const Album& album) const {
    const std::string path = pathOf(album.folder);
    uint64_t total = 0;
    forEachEntry(path, [&](const std::string& name) {
        struct stat info;
        if (stat((path + "/" + name).c_str(), &info) == 0) total += info.st_size;
    });
    return total;
}

bool Library::remove(const std::string& folder) {
    if (!isSafeName(folder)) return false;
    const std::string path = pathOf(folder);

    // First, so an interrupted delete leaves an incomplete album and not a broken one
    unlink((path + INFO_FILE).c_str());
    std::vector<std::string> names;
    forEachEntry(path, [&](const std::string& name) { names.push_back(name); });
    for (const std::string& name : names) unlink((path + "/" + name).c_str());
    rmdir(path.c_str());

    forget(folder);
    struct stat info;
    return stat(path.c_str(), &info) != 0;
}

bool Library::isSafeName(const std::string& name) {
    const auto isWord = [](unsigned char c) { return std::isalnum(c) || c == '_'; };
    const size_t dot = name.find('.');
    const std::string base = name.substr(0, dot);
    if (base.empty() || !std::all_of(base.begin(), base.end(), isWord)) return false;
    if (dot == std::string::npos) return true;
    const std::string extension = name.substr(dot + 1);
    return !extension.empty() && std::all_of(extension.begin(), extension.end(), isWord);
}

TrackList::TrackList(const Library& library, const std::string& folder) : folderPath(library.pathOf(folder)) {
    if (const File file = openInfo(folderPath)) offsets = findTracks(file.get());
}

bool TrackList::read(size_t index, Track& track) const {
    if (index >= offsets.size()) return false;
    const File file = openInfo(folderPath);
    if (!file || fseek(file.get(), offsets[index], SEEK_SET) != 0) return false;

    JsonDocument info;
    JsonFile json{file.get()};
    if (deserializeJson(info, json) || !Library::isSafeName(info["file"] | "")) return false;
    track.path = folderPath + "/" + info["file"].as<std::string>();
    track.title = info["title"] | "";
    track.artist = info["artist"] | "";
    track.seconds = info["duration"] | 0.0;
    return true;
}

std::string Track::folder() const {
    const size_t end = path.rfind('/');
    if (end == std::string::npos || !end) return "";
    const size_t start = path.rfind('/', end - 1);
    return start == std::string::npos ? "" : path.substr(start + 1, end - start - 1);
}

std::string Track::file() const {
    return path.substr(path.rfind('/') + 1);
}
