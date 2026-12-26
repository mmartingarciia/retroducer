#pragma once

#include <Battery.h>

#include <cstdint>

/** Turns the device on and off, and measures its battery. Off, the chip is in deep sleep. */
class Power {
public:
    /**
     * Call before anything else. If the wheel woke the chip up but was not held for a second, it goes
     * back to sleep. True if the user is still holding it.
     */
    static bool begin();

    /** Sleeps until the wheel is pressed. Everything has to be closed before. Does not return. */
    [[noreturn]] static void turnOff();

    /** Call on every loop. */
    void update();
    const Battery& battery() const { return charge; }

private:
    Battery charge;
    bool hasMeasured = false;
    uint32_t measuredAt = 0;
};
