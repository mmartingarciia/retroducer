#include "SdCard.h"

#include <SD.h>
#include <SPI.h>

#include "Pins.h"

namespace {
constexpr uint32_t SPEED_HZ = 20000000;
constexpr uint32_t POWER_UP_MS = 10;

// Its own bus: the screen uses the other one
SPIClass bus(HSPI);
}  // namespace

bool SdCard::begin() {
    digitalWrite(Pins::SD_POWER, LOW);
    pinMode(Pins::SD_POWER, OUTPUT);
    delay(POWER_UP_MS);
    bus.begin(Pins::SD_SCK, Pins::SD_MISO, Pins::SD_MOSI, Pins::SD_CS);
    return SD.begin(Pins::SD_CS, bus, SPEED_HZ, ROOT) && SD.cardType() != CARD_NONE;
}

void SdCard::end() {
    SD.end();
    bus.end();
    // Any wire left high would keep feeding the card through its data pins
    for (const uint8_t pin : {Pins::SD_SCK, Pins::SD_MISO, Pins::SD_MOSI, Pins::SD_CS}) pinMode(pin, INPUT);
    // Asleep the chip lets go of this pin, and the resistor of the transistor keeps it off
    digitalWrite(Pins::SD_POWER, HIGH);
}

DeviceApi::Space SdCard::space() {
    const uint64_t total = SD.totalBytes();
    return {total - SD.usedBytes(), total};
}
