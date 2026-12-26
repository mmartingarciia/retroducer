#pragma once

#include <Painter.h>

#include <memory>

/** The screen of the T-Display. It turns itself off when nobody touches anything. */
class Display {
public:
    Display();
    ~Display();

    /** False if there is not enough memory. */
    bool begin();

    void show(const View& view) { painter.show(view); }

    /** Something happened: turns on, and starts counting again. */
    void wake();
    void turnOff();
    bool isOn() const { return on; }

    /** Call on every loop. True once, when it turns off. */
    bool update(bool canSleep);

    /** True if what was last shown can already be seen. */
    bool isDone() const { return !on || painter.isDone(); }

private:
    class Panel;
    std::unique_ptr<Panel> panel;
    Painter painter;
    bool on = false;
    bool isLit = false;
    uint32_t touchedAt = 0;
};
