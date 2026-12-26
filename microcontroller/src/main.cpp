#include <Arduino.h>

#include <Library.h>

#include "Encoder.h"
#include "SdCard.h"

// For now it only prints the albums and what the wheel does, to check the wiring.
Encoder encoder;
Library library(SdCard::ROOT);

const char* nameOf(Gesture gesture) {
    switch (gesture) {
        case Gesture::Click: return "click";
        case Gesture::DoubleClick: return "double click";
        case Gesture::TripleClick: return "triple click";
        case Gesture::Hold: return "hold";
        case Gesture::LongHold: return "long hold";
        case Gesture::None: break;
    }
    return "";
}

void setup() {
    Serial.begin(115200);
    encoder.begin();
    Serial.println("Retroducer");

    if (!SdCard::begin()) Serial.println("No SD card");
    library.load();
    for (const Album& album : library.albums()) {
        Serial.printf("%s - %s (%u)\n", album.artist.c_str(), album.title.c_str(), album.trackCount);
    }
}

void loop() {
    if (const int turn = encoder.readTurn()) Serial.printf("turn %+d\n", turn);

    const Gesture gesture = encoder.readGesture();
    if (gesture != Gesture::None) Serial.println(nameOf(gesture));

    delay(1);
}
