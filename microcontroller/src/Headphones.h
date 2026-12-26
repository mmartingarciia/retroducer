#pragma once

#include <AudioBuffer.h>
#include <esp_a2dp_api.h>
#include <esp_avrc_api.h>
#include <esp_gap_bt_api.h>

#include <array>
#include <mutex>
#include <string>
#include <vector>

/**
 * Bluetooth headphones: finds them, connects and sends them the sound.
 * The Bluetooth task only leaves notes of what happened; update() decides what to do.
 */
class Headphones {
public:
    enum class State { Off, Idle, Searching, Connecting, Connected };
    enum class Button { None, Play, Pause, Next, Previous };

    using Address = std::array<uint8_t, ESP_BD_ADDR_LEN>;
    struct Device {
        std::string name;
        Address address{};
    };

    /** Fills that many frames. Runs in the Bluetooth task: it must not wait for anything. */
    using Render = void (*)(AudioFrame* target, size_t count);

    explicit Headphones(Render render);

    bool begin();
    /** Turns Bluetooth off and gives its memory back. Takes up to a few seconds. */
    void end();

    /** Looks for new ones for about 13 seconds. They have to be in pairing mode. */
    void search();
    std::vector<Device> found() const;

    void connect(const Device& device);
    /** Connects to the last ones used. False if there are none. */
    bool connectLast();

    /** Opens or closes the sound channel. Closed, the headphones save battery. */
    void setPlaying(bool playing) { shouldPlay = playing; }

    /** Call on every loop. */
    void update();

    State state() const;
    /** The ones that are connected, or the last ones used. */
    const Device& device() const { return last; }
    /** Button pressed on the headphones since the last call. */
    Button readButton();

private:
    enum class Link { Down, Opening, Up, Closing };

    // From the Bluetooth task
    static void onGap(esp_bt_gap_cb_event_t event, esp_bt_gap_cb_param_t* param);
    static void onSound(esp_a2d_cb_event_t event, esp_a2d_cb_param_t* param);
    static void onRemote(esp_avrc_tg_cb_event_t event, esp_avrc_tg_cb_param_t* param);
    static int32_t onNeedSound(uint8_t* data, int32_t length);
    void addFound(const esp_bt_gap_cb_param_t* param);
    void linkChanged(const esp_a2d_cb_param_t* param);
    void commandDone(const esp_a2d_cb_param_t* param);

    bool startStack();
    void keepConnection(uint32_t now);
    void keepSound(uint32_t now);
    void rememberConnected();

    static Headphones* instance;
    const Render render;

    // Only from the main task
    bool isOn = false;
    bool shouldPlay = false;
    Device last;
    bool wantsConnection = false;
    Device wanted;
    uint32_t wantedSince = 0;
    uint32_t openedAt = 0;
    uint32_t commandAt = 0;

    // Shared with the Bluetooth task
    mutable std::mutex mutex;
    std::vector<Device> devices;
    bool isSearching = false;
    Link link = Link::Down;
    Address linkAddress{};
    bool hasJustConnected = false;
    bool wasLost = false;
    bool isSoundOpen = false;
    bool isCommandPending = false;
    Button button = Button::None;
};
