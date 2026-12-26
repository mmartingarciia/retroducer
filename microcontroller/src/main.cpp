#include <Arduino.h>

#include "App.h"
#include "DeviceId.h"

App app;

void setup() {
    Serial.begin(115200);
    Serial.printf("Retroducer %s\n", deviceId().c_str());
    app.begin();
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
