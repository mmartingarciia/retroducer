#pragma once

#include <cstdint>

/**
 * Wiring of the LilyGO T-Display.
 * The board already uses 4, 5, 16, 18, 19 and 23 for the screen and 14 and 34 for the battery.
 * 0, 2, 12 and 15 decide how the chip boots, so nothing is connected to them.
 */
namespace Pins {
constexpr uint8_t SD_SCK = 25;
constexpr uint8_t SD_MOSI = 26;
constexpr uint8_t SD_MISO = 27;
constexpr uint8_t SD_CS = 33;

constexpr uint8_t ENCODER_A = 21;
constexpr uint8_t ENCODER_B = 22;
constexpr uint8_t ENCODER_BUTTON = 32;  // one of the few that can wake the chip up
}  // namespace Pins
