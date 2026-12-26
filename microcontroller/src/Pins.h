#pragma once

#include <cstdint>

/**
 * Wiring of the LilyGO T-Display.
 * 0, 2, 12 and 15 decide how the chip boots, so nothing is connected to them.
 */
namespace Pins {
constexpr uint8_t SD_SCK = 25;
constexpr uint8_t SD_MOSI = 26;
constexpr uint8_t SD_MISO = 27;
constexpr uint8_t SD_CS = 33;
constexpr uint8_t SD_POWER = 17;  // gate of the transistor that feeds the card: low is on

constexpr uint8_t ENCODER_A = 21;
constexpr uint8_t ENCODER_B = 22;
constexpr uint8_t ENCODER_BUTTON = 32;  // one of the few that can wake the chip up

// Already wired on the board
constexpr uint8_t BATTERY = 34;
constexpr uint8_t BATTERY_ENABLE = 14;
constexpr uint8_t SCREEN_MOSI = 19;
constexpr uint8_t SCREEN_SCK = 18;
constexpr uint8_t SCREEN_CS = 5;
constexpr uint8_t SCREEN_DC = 16;
constexpr uint8_t SCREEN_RESET = 23;
constexpr uint8_t SCREEN_LIGHT = 4;
}  // namespace Pins
