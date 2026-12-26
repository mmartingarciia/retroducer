#include "Power.h"

#include <Arduino.h>
#include <driver/rtc_io.h>
#include <esp_sleep.h>

#include "Pins.h"

namespace {
constexpr uint32_t HOLD_TO_TURN_ON_MS = 1000;
constexpr uint32_t RELEASED_MS = 50;  // longer than any bounce
constexpr uint32_t MEASURE_EVERY_MS = 10000;
constexpr int DIVIDER = 2;  // the board halves the voltage so the chip can measure it
constexpr gpio_num_t BUTTON = static_cast<gpio_num_t>(Pins::ENCODER_BUTTON);

bool isPressed() { return digitalRead(Pins::ENCODER_BUTTON) == LOW; }
}  // namespace

bool Power::begin() {
    // While sleeping it was frozen and belonged to the part that stays awake
    rtc_gpio_hold_dis(BUTTON);
    rtc_gpio_deinit(BUTTON);
    pinMode(Pins::ENCODER_BUTTON, INPUT_PULLUP);
    delay(1);
    if (esp_sleep_get_wakeup_causes() & BIT(ESP_SLEEP_WAKEUP_EXT1)) {
        // millis() started counting when the chip woke up
        while (millis() < HOLD_TO_TURN_ON_MS) {
            if (!isPressed()) turnOff();
            delay(5);
        }
    }
    pinMode(Pins::BATTERY_ENABLE, OUTPUT);
    digitalWrite(Pins::BATTERY_ENABLE, HIGH);
    return isPressed();
}

void Power::turnOff() {
    // Pressed is what wakes it up, so it has to be released first
    for (uint32_t pressedAt = millis(); millis() - pressedAt < RELEASED_MS; delay(1)) {
        if (isPressed()) pressedAt = millis();
    }
    digitalWrite(Pins::BATTERY_ENABLE, LOW);
    rtc_gpio_init(BUTTON);
    rtc_gpio_set_direction(BUTTON, RTC_GPIO_MODE_INPUT_ONLY);
    rtc_gpio_pulldown_dis(BUTTON);
    rtc_gpio_pullup_en(BUTTON);
    // Unlike ext0, ext1 works with that part of the chip off. ESP-IDF freezes the pin, pull-up included
    esp_sleep_enable_ext1_wakeup_io(BIT64(BUTTON), ESP_EXT1_WAKEUP_ALL_LOW);
    esp_deep_sleep_start();
}

void Power::update() {
    if (hasMeasured && millis() - measuredAt < MEASURE_EVERY_MS) return;
    hasMeasured = true;
    measuredAt = millis();
    charge.add(analogReadMilliVolts(Pins::BATTERY) * DIVIDER);
}
