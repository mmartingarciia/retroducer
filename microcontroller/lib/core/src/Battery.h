#pragma once

#include <cstdint>

/**
 * Turns the voltage into how much is left. It is only an estimate: the voltage hardly changes in the
 * middle of the charge and drops for a moment with each effort, so it is averaged and shown in 4 steps.
 */
class Battery {
public:
    static constexpr int MAX = 4;
    static constexpr int UNKNOWN = -1;

    /** Call every few seconds. */
    void add(int millivolts);

    /** From 0 to MAX, or UNKNOWN before the first reading. */
    int level() const { return current; }
    bool isLow() const { return current == 0; }
    /** Time to turn off, before the chip fails by itself in the middle of something. */
    bool isEmpty() const { return emptyReadings >= EMPTY_READINGS; }

private:
    static constexpr int EMPTY_READINGS = 3;

    int sum = 0;  // of the last readings, more or less
    int current = UNKNOWN;
    int emptyReadings = 0;
};
