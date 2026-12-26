#pragma once

#include <DNSServer.h>
#include <ESPAsyncWebServer.h>

#include <atomic>
#include <string>

struct WifiCredentials {
    std::string network;
    std::string password;
};

/** The device's own network, with a page to tell it the home WiFi from the phone. */
class SetupPortal {
public:
    SetupPortal();

    void begin(const std::string& name, const std::string& password, const std::string& error);
    void end();

    /** Call on every loop. True once, when the user has sent the form. */
    bool update(WifiCredentials& answer);

private:
    void onForm(AsyncWebServerRequest* request);

    AsyncWebServer server{80};
    DNSServer dns;
    std::string page;
    WifiCredentials received;          // written by the server's task before setting isReceived
    std::atomic<bool> isReceived{false};
    bool isAnswering = false;
    uint32_t receivedAt = 0;
};
