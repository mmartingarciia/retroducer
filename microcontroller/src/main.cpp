#include <Arduino.h>

#include "Encoder.h"

// For now it only prints what the wheel does, to check the wiring.
Encoder encoder;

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
}

void loop() {
    if (const int turn = encoder.readTurn()) Serial.printf("turn %+d\n", turn);

    const Gesture gesture = encoder.readGesture();
    if (gesture != Gesture::None) Serial.println(nameOf(gesture));

    delay(1);
}
