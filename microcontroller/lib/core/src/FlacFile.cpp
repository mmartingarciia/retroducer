#include "FlacFile.h"

#include <algorithm>
#include <iterator>

using namespace micro_flac;

bool FlacFile::open(const std::string& path, const Place& from) {
    file.reset(fopen(path.c_str(), "rb"));
    if (!file) return false;
    setvbuf(file.get(), nullptr, _IONBF, 0);  // it already reads in big pieces
    decoder.reset();
    inputStart = inputEnd = offset = nextBlock = 0;
    current = Place();
    if (readHeader() && (from.frame == 0 || jumpTo(from))) return true;
    close();
    return false;
}

size_t FlacFile::read(AudioFrame* target, size_t count) {
    int errors = 0;
    while (file) {
        const bool isNewBlock = decoder.get_pending_samples() == 0;
        size_t samples = 0;
        const auto result = decode(target, count, samples);

        if (samples) {
            if (isNewBlock) {
                current.offset = nextBlock;
                current.blockFrame = current.frame;
                nextBlock = offset;
            }
            current.frame += samples / 2;
            return samples / 2;
        }
        if (result == FLAC_DECODER_END_OF_STREAM) return 0;
        if (result == FLAC_DECODER_NEED_MORE_DATA && !refill()) return 0;
        if (result < 0) {
            // A damaged piece is skipped, unless there are too many
            if (++errors > MAX_ERRORS) return 0;
            nextBlock = offset;
        }
    }
    return 0;
}

FLACDecoderResult FlacFile::decode(AudioFrame* target, size_t count, size_t& samples) {
    size_t consumed = 0;
    const auto result = decoder.decode(input.data() + inputStart, inputEnd - inputStart, reinterpret_cast<uint8_t*>(target),
                                       count * sizeof(AudioFrame), consumed, samples);
    inputStart += consumed;
    offset += consumed;
    return result;
}

bool FlacFile::refill() {
    std::copy(input.begin() + inputStart, input.begin() + inputEnd, input.begin());
    inputEnd -= inputStart;
    inputStart = 0;
    const size_t bytes = fread(input.data() + inputEnd, 1, input.size() - inputEnd, file.get());
    inputEnd += bytes;
    return bytes > 0;
}

bool FlacFile::readHeader() {
    size_t samples = 0;
    FLACDecoderResult result;
    while ((result = decode(nullptr, 0, samples)) == FLAC_DECODER_NEED_MORE_DATA) {
        if (!refill()) return false;
    }
    if (result != FLAC_DECODER_HEADER_READY) return false;
    nextBlock = offset;
    const FLACStreamInfo& info = decoder.get_stream_info();
    return info.sample_rate() == SAMPLE_RATE && info.bits_per_sample() == 16 && info.num_channels() == 2;
}

bool FlacFile::jumpTo(const Place& place) {
    if (fseek(file.get(), place.offset, SEEK_SET) != 0) return false;
    inputStart = inputEnd = 0;
    offset = nextBlock = place.offset;
    current.frame = place.blockFrame;

    AudioFrame skipped[64];
    while (current.frame < place.frame) {
        if (!read(skipped, std::min<size_t>(std::size(skipped), place.frame - current.frame))) return false;
    }
    return true;
}
