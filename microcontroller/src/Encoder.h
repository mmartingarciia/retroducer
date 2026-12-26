#pragma once

#include <Gestures.h>

/** The wheel. Only reports what the user did; App decides what it means. */
class Encoder {
public:
    void begin();

    /** Positions turned since the last call: positive is clockwise. */
    int readTurn();

    /** Call on every loop. */
    Gesture readGesture();

    void ignorePress() { gestures.ignorePress(); }
    void setMaxClicks(uint8_t max) { gestures.setMaxClicks(max); }

private:
    Gestures gestures;
};
