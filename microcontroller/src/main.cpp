#include <Arduino.h>

#include "App.h"
#include "DeviceId.h"
#include "SerialMenu.h"

App app;
SerialMenu menu(app);

void setup() {
    Serial.begin(115200);
    Serial.printf("Retroducer %s\n", deviceId().c_str());
    app.begin();
    menu.begin();
}

void loop() {
    app.update();
    menu.update();
    delay(1);
}
