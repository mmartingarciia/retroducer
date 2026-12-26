#include <Arduino.h>
#include <DeviceApi.h>
#include <Library.h>
#include <WiFi.h>

#include "DeviceId.h"
#include "DeviceServer.h"
#include "Encoder.h"
#include "HomeNetwork.h"
#include "SdCard.h"

// Until there is a screen and a menu, it writes to the serial port and
// holding the wheel switches "Recibir música" on and off.
Encoder encoder;
Library library(SdCard::ROOT);
DeviceApi api(library, deviceId(), SdCard::space);
DeviceServer server(api);
HomeNetwork network(deviceId());

void printNetwork() {
    switch (network.state()) {
        case HomeNetwork::State::Off: Serial.println("WiFi off"); break;
        case HomeNetwork::State::Connecting: Serial.println("Connecting"); break;
        case HomeNetwork::State::Setup:
            Serial.printf("Join %s, password %s\n", network.setupName().c_str(), network.setupPassword().c_str());
            break;
        case HomeNetwork::State::Connected:
            Serial.printf("Ready at http://%s\n", WiFi.localIP().toString().c_str());
            break;
    }
}

void toggleReceiving() {
    if (network.state() == HomeNetwork::State::Off) {
        network.start();
    } else {
        server.end();
        network.stop();
    }
}

void setup() {
    Serial.begin(115200);
    encoder.begin();
    Serial.printf("Retroducer %s\n", deviceId().c_str());

    if (!SdCard::begin()) Serial.println("No SD card");
    library.load();
    for (const Album& album : library.albums()) {
        Serial.printf("%s - %s (%u)\n", album.artist.c_str(), album.title.c_str(), album.trackCount);
    }
}

void loop() {
    if (const int turn = encoder.readTurn()) Serial.printf("Turn %+d\n", turn);
    if (encoder.readGesture() == Gesture::Hold) toggleReceiving();

    network.update();
    static HomeNetwork::State shown = HomeNetwork::State::Off;
    if (network.state() != shown) {
        shown = network.state();
        printNetwork();
        if (shown == HomeNetwork::State::Connected) server.begin();
        else server.end();
    }
    delay(1);
}
