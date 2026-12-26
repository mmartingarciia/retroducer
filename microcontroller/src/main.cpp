#include <Arduino.h>

#include "App.h"
#include "DeviceId.h"
#include "Power.h"

App app;

void setup() {
    const bool isPressed = Power::begin();
    Serial.begin(115200);
    Serial.printf("Retroducer %s\n", deviceId().c_str());
    app.begin(isPressed);
}

void loop() {
    app.update();
    // To check on the board that memory is enough: type m in the monitor
    if (Serial.read() == 'm') {
        Serial.printf("Free: %lu, biggest piece: %lu, lowest so far: %lu\n", ESP.getFreeHeap(), ESP.getMaxAllocHeap(),
                      ESP.getMinFreeHeap());
    }
    delay(1);
}
