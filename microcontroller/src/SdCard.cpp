#include "SdCard.h"

#include <SD.h>
#include <SPI.h>

#include "Pins.h"

namespace {
constexpr uint32_t SPEED_HZ = 20000000;

// Its own bus: the screen uses the other one
SPIClass bus(HSPI);
}  // namespace

bool SdCard::begin() {
    bus.begin(Pins::SD_SCK, Pins::SD_MISO, Pins::SD_MOSI, Pins::SD_CS);
    return SD.begin(Pins::SD_CS, bus, SPEED_HZ, ROOT) && SD.cardType() != CARD_NONE;
}

void SdCard::end() { SD.end(); }

DeviceApi::Space SdCard::space() {
    const uint64_t total = SD.totalBytes();
    return {total - SD.usedBytes(), total};
}
