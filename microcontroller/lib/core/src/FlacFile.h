#pragma once

#include <micro_flac/flac_decoder.h>

#include <cstdint>
#include <cstdio>
#include <memory>
#include <string>
#include <vector>

#include "AudioBuffer.h"

/** Reads the sound of a FLAC a bit at a time. Only accepts what the backend sends: 44.1 kHz, 16 bits, stereo. */
class FlacFile {
public:
    /** A place to continue from. FLAC cannot jump to a second, but it can to the start of a block. */
    struct Place {
        uint32_t offset = 0;      // where the block starts in the file
        uint32_t blockFrame = 0;  // frames before that block
        uint32_t frame = 0;       // frames already read
    };

    FlacFile() : input(INPUT_BYTES) {}

    bool open(const std::string& path) { return open(path, Place()); }
    bool open(const std::string& path, const Place& from);
    void close() { file.reset(); }
    bool isOpen() const { return file != nullptr; }

    /** Returns how many frames it read. 0 is the end of the file, or that it cannot be read further. */
    size_t read(AudioFrame* target, size_t count);

    Place place() const { return current; }

private:
    static constexpr size_t INPUT_BYTES = 4096;
    // It looks for the next block a few bytes at a time: this is enough to go past several damaged ones
    static constexpr int MAX_ERRORS = 4000;

    struct CloseFile {
        void operator()(FILE* f) const { fclose(f); }
    };

    micro_flac::FLACDecoderResult decode(AudioFrame* target, size_t count, size_t& samples);
    bool refill();
    bool readHeader();
    bool jumpTo(const Place& place);

    std::unique_ptr<FILE, CloseFile> file;
    micro_flac::FLACDecoder decoder;
    std::vector<uint8_t> input;
    size_t inputStart = 0;
    size_t inputEnd = 0;
    uint32_t offset = 0;     // of the next byte the decoder will take
    uint32_t nextBlock = 0;  // where the block after the current one starts
    Place current;
};
