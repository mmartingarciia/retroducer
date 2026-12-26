#include "DeviceServer.h"

#include <ESPmDNS.h>

namespace {
constexpr char HOST_NAME[] = "retroducer";  // http://retroducer.local, the backend's default
constexpr char JSON[] = "application/json";

std::string argument(const AsyncWebServerRequest* request, const char* name) {
    const AsyncWebParameter* param = request->getParam(name);
    return param ? param->value().c_str() : "";
}
}  // namespace

DeviceServer::DeviceServer(DeviceApi& api) : api(api) {
    server.on("/api/status", HTTP_GET, [this](AsyncWebServerRequest* request) {
        request->send(200, JSON, this->api.status().c_str());
    });
    server.on("/api/albums", HTTP_GET, [this](AsyncWebServerRequest* request) {
        request->send(200, JSON, this->api.albums().c_str());
    });
    server.on("/api/albums", HTTP_DELETE, [this](AsyncWebServerRequest* request) {
        request->send(this->api.removeAlbum(argument(request, "album")));
    });
    server.on(
        "/api/files", HTTP_PUT, [this](AsyncWebServerRequest* request) { onFileEnd(request); }, nullptr,
        [this](AsyncWebServerRequest* request, uint8_t* data, size_t length, size_t index, size_t total) {
            onFilePart(request, data, length, index, total);
        });
}

void DeviceServer::begin() {
    if (running) return;
    api.open();
    server.begin();
    MDNS.begin(HOST_NAME);
    MDNS.addService("http", "tcp", 80);
    running = true;
}

void DeviceServer::end() {
    if (!running) return;
    MDNS.end();
    server.end();
    api.close();
    running = false;
}

void DeviceServer::onFilePart(AsyncWebServerRequest* request, const uint8_t* data, size_t length, size_t index,
                              size_t total) {
    if (index == 0) {
        // The answer goes at the end, so it is kept with the request, which frees it
        int* code = static_cast<int*>(malloc(sizeof(int)));
        if (!code) return;
        *code = api.startFile(request, argument(request, "album"), argument(request, "name"), total);
        request->_tempObject = code;
        request->onDisconnect([this, request] { api.cancelFile(request); });
    }
    api.receive(request, data, length);
}

void DeviceServer::onFileEnd(AsyncWebServerRequest* request) {
    const int* code = static_cast<const int*>(request->_tempObject);
    if (!code) return request->send(400);  // it had no content
    request->send(*code == 201 ? api.finishFile(request) : *code);
}
