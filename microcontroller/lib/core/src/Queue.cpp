#include "Queue.h"

#include <numeric>
#include <utility>

void Queue::load(size_t trackCount, int start) {
    if (start == NONE) start = shuffled && trackCount ? random(trackCount) : 0;
    arrange(trackCount, start);
}

int Queue::current() const {
    return order.empty() ? NONE : order[position];
}

bool Queue::skip(int steps) {
    const int target = static_cast<int>(position) + steps;
    if (target < 0 || target >= static_cast<int>(order.size())) return false;
    position = target;
    return true;
}

void Queue::toggleShuffle() {
    shuffled = !shuffled;
    if (!order.empty()) arrange(order.size(), order[position]);
}

void Queue::arrange(size_t trackCount, uint16_t start) {
    order.resize(trackCount);
    std::iota(order.begin(), order.end(), 0);
    position = 0;
    if (!trackCount) return;
    if (!shuffled) {
        position = start;
        return;
    }

    // The chosen track goes first and the rest is mixed
    std::swap(order[0], order[start]);
    for (size_t i = trackCount - 1; i > 1; i--) {
        std::swap(order[i], order[1 + random(i)]);
    }
}
