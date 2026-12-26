#include <Player.h>
#include <micro_flac/flac_encoder.h>
#include <unity.h>

#include <algorithm>
#include <atomic>
#include <filesystem>
#include <fstream>
#include <functional>
#include <thread>

namespace fs = std::filesystem;
using State = Player::State;

static fs::path root;

void setUp() {
    char name[] = "/tmp/retroducer-XXXXXX";
    root = mkdtemp(name);
}
void tearDown() { fs::remove_all(root); }

/** Each frame says which track it is and its place in it, so nothing can be lost or repeated unnoticed. */
static AudioFrame frameOf(int track, uint32_t i) { return {static_cast<int16_t>(track), static_cast<int16_t>(i)}; }

static void writeFlac(const fs::path& path, int track, uint32_t length, uint32_t rate = SAMPLE_RATE) {
    std::vector<AudioFrame> sound(length);
    for (uint32_t i = 0; i < length; i++) sound[i] = frameOf(track, i);

    micro_flac::FLACEncoderOptions options;
    options.block_size = 1152;
    micro_flac::FLACEncoder encoder(micro_flac::PcmFormat{rate, 2, 16}, options);
    std::vector<uint8_t> output(encoder.get_max_output_bytes());
    std::ofstream file(path, std::ios::binary);
    const auto save = [&](size_t bytes) { file.write(reinterpret_cast<const char*>(output.data()), bytes); };

    size_t written = 0;
    TEST_ASSERT_EQUAL(micro_flac::FLAC_ENCODER_SUCCESS, encoder.write_header(output.data(), output.size(), written));
    save(written);
    const auto* input = reinterpret_cast<const uint8_t*>(sound.data());
    size_t left = length * sizeof(AudioFrame);
    while (left >= encoder.get_input_block_bytes()) {
        size_t consumed = 0;
        TEST_ASSERT_TRUE(encoder.encode(input, left, output.data(), output.size(), consumed, written) >= 0);
        save(written);
        input += consumed;
        left -= consumed;
    }
    TEST_ASSERT_TRUE(encoder.finish(input, left, output.data(), output.size(), written) >= 0);
    save(written);
}

/** Tracks are numbered: album 1 has 11, 12, 13... */
static void writeAlbum(int number, const std::vector<uint32_t>& lengths) {
    const fs::path folder = root / "music" / ("a" + std::to_string(number));
    fs::create_directories(folder);
    std::string tracks;
    for (size_t i = 0; i < lengths.size(); i++) {
        const int track = number * 10 + i + 1;
        const std::string file = std::to_string(track) + ".flac";
        writeFlac(folder / file, track, lengths[i]);
        tracks += (i ? "," : "") + (R"({"file":")" + file) + R"(","title":")" + std::to_string(track) + R"(","artist":"X","duration":1})";
    }
    std::ofstream(folder / "album.json") << R"({"id":"x","title":")" << number << R"(","artist":"X","tracks":[)" << tracks << "]}";
}

struct Device {
    Library library{root};
    Player player{library, 4096, [](uint32_t n) { return n - 1; }};

    Device() {
        library.load();
        player.volume().set(Volume::MAX);
        player.setOutputReady(true);
    }

    /** Plays that much time, or until it stops by itself. Leaves out the silence. */
    std::vector<AudioFrame> listen(size_t frames = 1000000) {
        std::vector<AudioFrame> heard;
        AudioFrame chunk[128];
        while (heard.size() < frames) {
            while (player.fill()) {}
            if (player.state() != State::Playing) break;
            const size_t count = std::min(std::size(chunk), frames - heard.size());
            player.render(chunk, count);
            for (size_t i = 0; i < count; i++) {
                if (chunk[i].left) heard.push_back(chunk[i]);
            }
        }
        return heard;
    }
};

static void assertTrack(const std::vector<AudioFrame>& heard, size_t from, int track, uint32_t start, uint32_t count) {
    TEST_ASSERT_TRUE(heard.size() >= from + count);
    for (uint32_t i = 0; i < count; i++) {
        const AudioFrame expected = frameOf(track, start + i);
        if (heard[from + i].left != expected.left || heard[from + i].right != expected.right) {
            TEST_ASSERT_EQUAL_MESSAGE(expected.left, heard[from + i].left, "track");
            TEST_ASSERT_EQUAL_MESSAGE(expected.right, heard[from + i].right, "frame");
        }
    }
}

void plays_the_album_without_gaps_and_stops() {
    writeAlbum(1, {5000, 700, 9001});
    Device device;
    device.player.playAlbum(device.library.albums()[0]);
    const auto heard = device.listen();
    TEST_ASSERT_EQUAL(5000 + 700 + 9001, heard.size());
    assertTrack(heard, 0, 11, 0, 5000);
    assertTrack(heard, 5000, 12, 0, 700);
    assertTrack(heard, 5700, 13, 0, 9001);
    TEST_ASSERT_TRUE(device.player.state() == State::Paused);

    device.player.toggle();
    assertTrack(device.listen(100), 0, 13, 0, 100);
}

void starts_at_the_chosen_track_and_moves() {
    writeAlbum(1, {5000, 5000, 5000});
    Device device;
    device.player.playAlbum(device.library.albums()[0], 1);
    assertTrack(device.listen(100), 0, 12, 0, 100);
    device.player.next();
    TEST_ASSERT_EQUAL_STRING("13", device.player.track().title.c_str());
    assertTrack(device.listen(100), 0, 13, 0, 100);
    device.player.next();  // it is the last one: nothing happens
    assertTrack(device.listen(100), 0, 13, 100, 100);
    device.player.previous();
    assertTrack(device.listen(100), 0, 12, 0, 100);
}

void previous_restarts_the_track_after_a_while() {
    const uint32_t restart = (Player::RESTART_AFTER_SECONDS + 1) * SAMPLE_RATE;
    writeAlbum(1, {5000, restart + 10000});
    Device device;
    device.player.playAlbum(device.library.albums()[0], 1);
    device.listen(restart + 10);
    TEST_ASSERT_EQUAL(Player::RESTART_AFTER_SECONDS + 1, device.player.second());
    device.player.previous();
    TEST_ASSERT_EQUAL(0, device.player.second());
    assertTrack(device.listen(100), 0, 12, 0, 100);
}

void pause_continues_in_the_same_place() {
    writeAlbum(1, {20000});
    Device device;
    device.player.playAlbum(device.library.albums()[0]);
    device.listen(7000);
    device.player.toggle();
    AudioFrame silence[3] = {{1, 1}, {1, 1}, {1, 1}};
    device.player.render(silence, 3);
    TEST_ASSERT_EQUAL(0, silence[2].left);
    device.player.toggle();
    assertTrack(device.listen(1000), 0, 11, 7000, 1000);
}

void waits_for_the_headphones() {
    writeAlbum(1, {20000});
    Device device;
    device.player.setOutputReady(false);
    device.player.playAlbum(device.library.albums()[0]);
    TEST_ASSERT_TRUE(device.player.state() == State::Waiting);
    device.player.setOutputReady(true);
    TEST_ASSERT_TRUE(device.player.state() == State::Playing);
    device.listen(500);

    // If they are lost it pauses, and stays like that when they come back
    device.player.setOutputReady(false);
    device.player.setOutputReady(true);
    TEST_ASSERT_TRUE(device.player.state() == State::Paused);
    device.player.play();
    assertTrack(device.listen(100), 0, 11, 500, 100);
}

void receiving_music_does_not_lose_the_place() {
    writeAlbum(1, {30000, 100});
    for (const uint32_t played : {1u, 1151u, 1152u, 9999u, 25000u}) {
        Device device;
        device.player.playAlbum(device.library.albums()[0]);
        device.listen(played);
        device.player.closeCard();
        TEST_ASSERT_FALSE(device.player.fill());
        device.player.reopenCard();
        device.player.play();
        const auto heard = device.listen();
        TEST_ASSERT_EQUAL(30000 - played + 100, heard.size());
        assertTrack(heard, 0, 11, played, 30000 - played);
    }
}

void the_album_can_change_while_receiving() {
    writeAlbum(1, {30000, 30000});
    writeAlbum(2, {30000});
    Device device;
    const auto change = [&](const std::function<void()>& use) {
        device.player.playAlbum(device.library.albums()[0]);
        device.listen(9000);
        device.player.closeCard();
        use();
        device.player.reopenCard();
        device.player.play();
        return device.listen();
    };
    // Sent again with other tracks: whatever plays, it ends well
    TEST_ASSERT_TRUE(change([] { writeAlbum(1, {500}); }).size() < 5000);
    // Deleted: only what was already prepared is heard
    TEST_ASSERT_TRUE(change([&] { device.library.remove("a1"); }).size() < 5000);
    TEST_ASSERT_TRUE(device.player.state() == State::Stopped);
}

/** Turns off after a while and on again, with whatever `meanwhile` does to the card. */
static std::string leaveAt(const std::function<void(Player&, const Library&)>& start, size_t frames) {
    Device device;
    start(device.player, device.library);
    device.listen(frames);
    device.player.closeCard();
    return device.player.bookmark().text();
}

static void playFirst(Player& player, const Library& library) { player.playAlbum(library.albums()[0], 1); }

void goes_on_after_turning_off() {
    writeAlbum(1, {3000, 30000, 2000});
    const std::string saved = leaveAt(playFirst, 9000);
    Device device;
    TEST_ASSERT_TRUE(device.player.resume(Bookmark::parse(saved)));
    TEST_ASSERT_TRUE(device.player.state() == State::Paused);
    TEST_ASSERT_EQUAL(2, device.player.place().number);
    device.player.play();
    const auto heard = device.listen();
    TEST_ASSERT_EQUAL(12, heard[0].left);
    const int start = heard[0].right;
    TEST_ASSERT_TRUE(start >= 9000 && start <= 9000 + 4096);
    TEST_ASSERT_EQUAL(30000 - start + 2000, heard.size());
}

void goes_on_with_what_is_left_on_the_card() {
    writeAlbum(1, {3000, 30000});
    writeAlbum(2, {3000});
    const std::string saved = leaveAt(playFirst, 9000);
    writeAlbum(1, {500});  // sent again with fewer tracks
    {
        Device device;
        TEST_ASSERT_TRUE(device.player.resume(Bookmark::parse(saved)));
        device.player.play();
        const auto heard = device.listen();
        TEST_ASSERT_EQUAL(500, heard.size());
        TEST_ASSERT_EQUAL(11, heard[0].left);
    }
    fs::remove_all(root / "music" / "a1");
    Device device;
    TEST_ASSERT_FALSE(device.player.resume(Bookmark::parse(saved)));
    TEST_ASSERT_TRUE(device.player.state() == State::Stopped);
}

void goes_on_mixing_everything() {
    writeAlbum(1, {3000, 3000});
    writeAlbum(2, {3000, 9000});
    writeAlbum(3, {3000});
    const std::string saved = leaveAt([](Player& player, const Library&) { player.playEverything(); }, 1000);
    Device device;
    const Bookmark bookmark = Bookmark::parse(saved);
    TEST_ASSERT_TRUE(bookmark.isShuffled);
    TEST_ASSERT_TRUE(device.player.resume(bookmark));
    TEST_ASSERT_EQUAL_STRING(bookmark.file.c_str(), device.player.track().file().c_str());
    TEST_ASSERT_EQUAL(1, device.player.place().number);
    TEST_ASSERT_EQUAL(5, device.player.place().total);
}

void a_bad_bookmark_is_empty() {
    for (const char* text : {"", "x", "1 2 3", "0 1 2 3 ", "0 1 2 3 folder", "a b c d e/f"}) {
        TEST_ASSERT_TRUE(Bookmark::parse(text).isEmpty());
    }
    Device device;
    TEST_ASSERT_TRUE(device.player.bookmark().text().empty());
    TEST_ASSERT_FALSE(device.player.resume(Bookmark()));
    const Bookmark spaces = Bookmark::parse("1 20 30 40 my folder/1.flac");
    TEST_ASSERT_EQUAL_STRING("1 20 30 40 my folder/1.flac", spaces.text().c_str());
}

void mixes_all_the_music() {
    writeAlbum(1, {300, 300});
    writeAlbum(2, {300});
    writeAlbum(3, {300, 300, 300});
    Device device;
    device.player.playEverything();
    const auto heard = device.listen();
    TEST_ASSERT_EQUAL(6 * 300, heard.size());
    std::vector<int> tracks;
    for (size_t i = 0; i < heard.size(); i += 300) tracks.push_back(heard[i].left);
    const std::vector<int> inOrder = {11, 12, 21, 31, 32, 33};
    TEST_ASSERT_TRUE(tracks != inOrder);
    std::sort(tracks.begin(), tracks.end());
    TEST_ASSERT_TRUE(tracks == inOrder);
}

void skips_what_it_cannot_read() {
    writeAlbum(1, {300, 300, 300, 300});
    const fs::path folder = root / "music/a1";
    fs::remove(folder / "11.flac");
    writeFlac(folder / "12.flac", 12, 300, 48000);
    std::ofstream(folder / "13.flac") << "this is not music";
    Device device;
    device.player.playAlbum(device.library.albums()[0]);
    const auto heard = device.listen();
    TEST_ASSERT_EQUAL(300, heard.size());
    assertTrack(heard, 0, 14, 0, 300);

    fs::remove_all(folder);
    device.player.play();
    device.listen();
    device.player.playAlbum(device.library.albums()[0]);
    TEST_ASSERT_TRUE(device.player.state() == State::Stopped);
    device.player.next();
    device.player.previous();
    device.player.toggle();
    TEST_ASSERT_TRUE(device.player.state() == State::Stopped);
}

void survives_damaged_and_cut_files() {
    writeAlbum(1, {20000, 300});
    const fs::path path = root / "music/a1/11.flac";
    {
        std::fstream file(path, std::ios::in | std::ios::out | std::ios::binary);
        file.seekp(fs::file_size(path) / 2);
        file << "damaged on purpose, this is not a valid block";
    }
    Device device;
    device.player.playAlbum(device.library.albums()[0]);
    auto heard = device.listen();
    TEST_ASSERT_TRUE(heard.size() > 10000);
    TEST_ASSERT_EQUAL(12, heard.back().left);

    fs::resize_file(path, fs::file_size(path) / 3);
    device.player.playAlbum(device.library.albums()[0]);
    heard = device.listen();
    TEST_ASSERT_TRUE(heard.size() > 300);
    TEST_ASSERT_EQUAL(12, heard.back().left);
}

void volume_goes_from_silence_to_full() {
    Volume volume;
    int16_t last = -1;
    for (int step = 0; step <= Volume::MAX; step++) {
        volume.set(step);
        AudioFrame loudest = {32767, -32768};
        volume.apply(&loudest, 1);
        TEST_ASSERT_TRUE(loudest.left > last);
        last = loudest.left;
        if (step == 0) TEST_ASSERT_EQUAL(0, loudest.right);
        if (step == Volume::MAX) TEST_ASSERT_EQUAL(-32768, loudest.right);
    }
    TEST_ASSERT_EQUAL(32767, last);
    volume.change(5);
    TEST_ASSERT_EQUAL(Volume::MAX, volume.get());
    volume.change(-100);
    TEST_ASSERT_EQUAL(0, volume.get());
}

/** Like on the device: orders, card and headphones at the same time. */
void three_tasks_at_once() {
    writeAlbum(1, {9000, 9000, 9000});
    writeAlbum(2, {9000, 9000});
    Device device;
    std::atomic<bool> isOver{false};
    std::thread sound([&] { while (!isOver) device.player.fill(); });
    std::thread bluetooth([&] {
        AudioFrame chunk[128];
        while (!isOver) device.player.render(chunk, 128);
    });
    for (int i = 0; i < 300; i++) {
        switch (i % 7) {
            case 0: device.player.playEverything(); break;
            case 1: device.player.next(); break;
            case 2: device.player.previous(); break;
            case 3: device.player.toggle(); break;
            case 4: device.player.closeCard(); device.player.reopenCard(); break;
            case 5: device.player.setOutputReady(i % 2); break;
            case 6: device.player.track(); device.player.second(); break;
        }
    }
    isOver = true;
    sound.join();
    bluetooth.join();
}

int main() {
    UNITY_BEGIN();
    RUN_TEST(plays_the_album_without_gaps_and_stops);
    RUN_TEST(starts_at_the_chosen_track_and_moves);
    RUN_TEST(previous_restarts_the_track_after_a_while);
    RUN_TEST(pause_continues_in_the_same_place);
    RUN_TEST(waits_for_the_headphones);
    RUN_TEST(receiving_music_does_not_lose_the_place);
    RUN_TEST(the_album_can_change_while_receiving);
    RUN_TEST(goes_on_after_turning_off);
    RUN_TEST(goes_on_with_what_is_left_on_the_card);
    RUN_TEST(goes_on_mixing_everything);
    RUN_TEST(a_bad_bookmark_is_empty);
    RUN_TEST(mixes_all_the_music);
    RUN_TEST(skips_what_it_cannot_read);
    RUN_TEST(survives_damaged_and_cut_files);
    RUN_TEST(volume_goes_from_silence_to_full);
    RUN_TEST(three_tasks_at_once);
    return UNITY_END();
}
