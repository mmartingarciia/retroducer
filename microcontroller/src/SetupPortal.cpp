#include "SetupPortal.h"

#include <SetupPage.h>
#include <WiFi.h>

#include <algorithm>
#include <vector>

namespace {
constexpr uint32_t LAST_PAGE_MS = 1500;  // so the phone gets the answer before losing the network
constexpr char HTML[] = "text/html; charset=utf-8";

std::vector<std::string> findNetworks() {
    std::vector<std::string> names;
    const int count = WiFi.scanNetworks();  // strongest first
    for (int i = 0; i < count; i++) {
        const std::string name = WiFi.SSID(i).c_str();
        if (!name.empty() && std::find(names.begin(), names.end(), name) == names.end()) names.push_back(name);
    }
    WiFi.scanDelete();
    return names;
}

std::string field(const AsyncWebServerRequest* request, const char* name) {
    const AsyncWebParameter* param = request->getParam(name, true);
    return param ? param->value().c_str() : "";
}
}  // namespace

SetupPortal::SetupPortal() {
    server.on("/", HTTP_GET, [this](AsyncWebServerRequest* request) { request->send(200, HTML, page.c_str()); });
    server.on("/wifi", HTTP_POST, [this](AsyncWebServerRequest* request) { onForm(request); });
    // Phones try some address to see if there is internet: this makes them open the page by themselves
    server.onNotFound([](AsyncWebServerRequest* request) {
        request->redirect(("http://" + WiFi.softAPIP().toString() + "/").c_str());
    });
}

void SetupPortal::begin(const std::string& name, const std::string& password, const std::string& error) {
    WiFi.mode(WIFI_STA);
    page = setupPage(findNetworks(), error);
    isReceived = isAnswering = false;
    WiFi.mode(WIFI_AP);
    WiFi.softAP(name.c_str(), password.c_str());
    dns.start(53, "*", WiFi.softAPIP());
    server.begin();
}

void SetupPortal::end() {
    server.end();
    dns.stop();
    WiFi.softAPdisconnect(true);
}

bool SetupPortal::update(WifiCredentials& answer) {
    dns.processNextRequest();
    if (!isReceived) return false;
    if (!isAnswering) {
        isAnswering = true;
        receivedAt = millis();
    }
    if (millis() - receivedAt < LAST_PAGE_MS) return false;
    answer = received;
    isReceived = isAnswering = false;
    return true;
}

void SetupPortal::onForm(AsyncWebServerRequest* request) {
    std::string network = field(request, "network");
    if (network.empty()) network = field(request, "other");
    if (network.empty()) return request->redirect("/");
    if (!isReceived) {
        received = {network, field(request, "password")};
        isReceived = true;
    }
    request->send(200, HTML, setupDonePage().c_str());
}
