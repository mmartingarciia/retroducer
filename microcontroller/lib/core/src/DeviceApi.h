#pragma once

#include <cstdint>
#include <functional>
#include <map>
#include <memory>
#include <mutex>
#include <string>

#include "Library.h"
#include "Upload.h"

/**
 * What the backend can ask for. The protocol is described in backend/device/simulator.js.
 * Does not know about WiFi or HTTP: it gets the data and returns the status code to answer.
 *
 * Requests arrive from another task. Between open() and close() the library belongs to this class.
 */
class DeviceApi {
public:
    struct Space {
        uint64_t freeBytes;
        uint64_t totalBytes;
    };
    /** Tells requests apart: the address of the request that is sending the file. */
    using Sender = const void*;

    DeviceApi(Library& library, std::string deviceId, std::function<Space()> readSpace)
        : library(library), deviceId(std::move(deviceId)), readSpace(std::move(readSpace)) {}

    void open();
    /** From here on every request is turned down, and a file that was arriving is discarded. */
    void close();

    std::string status();
    std::string albums();

    /** Returns 201 if the file can be sent. Only one is received at a time. */
    int startFile(Sender sender, const std::string& folder, const std::string& name, uint64_t length);
    void receive(Sender sender, const uint8_t* data, size_t length);
    int finishFile(Sender sender);
    void cancelFile(Sender sender);

    int removeAlbum(const std::string& folder);

    struct News {
        bool isReceiving = false;
        std::string lastAlbum;  // title of the last one that arrived whole
    };
    /** For the screen. Leaves `news` as it was if a request is using the card, so it never waits. */
    void readNews(News& news);

private:
    struct Incoming {
        Incoming(const Library& library, const std::string& folder, const std::string& name)
            : upload(library, folder, name) {}
        Upload upload;
        Sender sender = nullptr;
        std::string folder;
        bool isAlbumInfo = false;
        uint64_t missingBytes = 0;
        bool failed = false;
    };

    void describe(const std::string& folder);

    Library& library;
    const std::string deviceId;
    const std::function<Space()> readSpace;

    std::mutex mutex;
    bool isOpen = false;
    std::unique_ptr<Incoming> incoming;
    std::string lastAlbum;
    // The webapp asks for the list every 2 seconds and reading it from the card is slow
    std::map<std::string, std::string> descriptions;
};
