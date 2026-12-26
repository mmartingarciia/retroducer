#include "Battery.h"

namespace {
// Of a LiPo cell while it is being used: about 80, 50, 25 and 10 % left
constexpr int STEPS[] = {3500, 3650, 3750, 3900};
constexpr int EMPTY = 3350;
constexpr int NOT_A_BATTERY = 2500;  // none connected, as on the desk with only the cable
constexpr int MARGIN = 50;  // so it does not go back and forth between two steps
constexpr int READINGS = 16;  // in the average, so one bad reading does not show

int stepOf(int millivolts) {
    int step = 0;
    for (const int start : STEPS) step += millivolts >= start;
    return step;
}
}  // namespace

void Battery::add(int millivolts) {
    if (millivolts < NOT_A_BATTERY) return;
    sum = current == UNKNOWN ? millivolts * READINGS : sum - sum / READINGS + millivolts;
    const int average = sum / READINGS;
    // It goes down at once, but only goes up if it clearly passed the step: that is, when charging
    const int step = stepOf(average);
    if (current == UNKNOWN || step < current) current = step;
    else current = stepOf(average - MARGIN) > current ? stepOf(average - MARGIN) : current;
    emptyReadings = millivolts < EMPTY ? emptyReadings + 1 : 0;
}
