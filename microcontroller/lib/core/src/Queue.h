#pragma once

#include <cstddef>
#include <cstdint>
#include <functional>
#include <vector>

/**
 * Play order. Follows the same rules as the webapp's queue.
 * Only knows positions in the track list, so it takes 2 bytes per track.
 */
class Queue {
public:
    static constexpr int NONE = -1;

    /** `random(n)` returns a number from 0 to n - 1. */
    using Random = std::function<uint32_t(uint32_t)>;

    explicit Queue(Random random) : random(std::move(random)) {}

    /** Without `start` it begins with the first track, or a random one when shuffled. */
    void load(size_t trackCount, int start = NONE);

    /** Track that is playing, or NONE if the queue is empty. */
    int current() const;

    /** Place of the current track in the play order, from 0. */
    size_t place() const { return position; }
    size_t size() const { return order.size(); }

    /** Moves `steps` places. Stays where it is and returns false if there is nothing there. */
    bool skip(int steps);

    /** Changes the order of what is left without touching the current track. */
    void toggleShuffle();
    bool isShuffled() const { return shuffled; }

private:
    void arrange(size_t trackCount, uint16_t start);

    Random random;
    std::vector<uint16_t> order;
    size_t position = 0;
    bool shuffled = false;
};
