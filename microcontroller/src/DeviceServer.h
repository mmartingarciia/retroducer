#pragma once

#include <DeviceApi.h>
#include <ESPAsyncWebServer.h>

/** Receives the backend's requests over HTTP and passes them to DeviceApi. */
class DeviceServer {
public:
    explicit DeviceServer(DeviceApi& api);

    void begin();
    void end();
    bool isRunning() const { return running; }

private:
    void onFilePart(AsyncWebServerRequest* request, const uint8_t* data, size_t length, size_t index, size_t total);
    void onFileEnd(AsyncWebServerRequest* request);

    DeviceApi& api;
    AsyncWebServer server{80};
    bool running = false;
};
