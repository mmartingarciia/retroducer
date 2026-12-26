#include "Encoder.h"

#include <Arduino.h>
#include <Quadrature.h>

#include <atomic>

#include "Pins.h"

namespace {
// Alps EC11 with 30 positions and 15 pulses. Set to 4 if it takes two clicks to move one place.
constexpr uint8_t CHANGES_PER_POSITION = 2;

Quadrature quadrature(CHANGES_PER_POSITION);
std::atomic<int> turned{0};

// By interrupt, so no turn is lost while something else is running
void IRAM_ATTR onTurn() {
    turned += quadrature.update(digitalRead(Pins::ENCODER_A), digitalRead(Pins::ENCODER_B));
}
}  // namespace

void Encoder::begin() {
    pinMode(Pins::ENCODER_A, INPUT_PULLUP);
    pinMode(Pins::ENCODER_B, INPUT_PULLUP);
    pinMode(Pins::ENCODER_BUTTON, INPUT_PULLUP);
    attachInterrupt(digitalPinToInterrupt(Pins::ENCODER_A), onTurn, CHANGE);
    attachInterrupt(digitalPinToInterrupt(Pins::ENCODER_B), onTurn, CHANGE);
}

int Encoder::readTurn() {
    return turned.exchange(0);
}

Gesture Encoder::readGesture() {
    return gestures.update(digitalRead(Pins::ENCODER_BUTTON) == LOW, millis());
}
