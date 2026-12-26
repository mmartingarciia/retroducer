#include "Headphones.h"

#include <Arduino.h>
#include <Preferences.h>
#include <esp32-hal-alloc-bt-classic-mem.h>  // without it, the Bluetooth memory is freed when booting
#include <esp32-hal-bt.h>
#include <esp_a2dp_legacy_api.h>
#include <esp_bt_device.h>
#include <esp_bt_main.h>

#include <algorithm>
#include <cstring>
#include <utility>

namespace {
constexpr char NAME[] = "Retroducer";
constexpr char STORAGE[] = "headphones";
constexpr uint8_t SEARCH_LENGTH = 10;            // in units of 1.28 seconds
constexpr uint32_t CONNECT_TIMEOUT_MS = 20000;   // gives time to turn them on
constexpr uint32_t GIVE_UP_MS = 10000;
constexpr uint32_t RETRY_MS = 1000;
constexpr uint32_t COMMAND_TIMEOUT_MS = 3000;
constexpr uint32_t TURN_OFF_TIMEOUT_MS = 2000;

using Lock = std::lock_guard<std::mutex>;

Headphones::Device readSaved() {
    Preferences storage;
    Headphones::Device device;
    if (!storage.begin(STORAGE, true)) return device;
    if (storage.getBytes("address", device.address.data(), device.address.size()) == device.address.size()) {
        device.name = storage.getString("name", "").c_str();
    }
    return device;
}

void save(const Headphones::Device& device) {
    Preferences storage;
    storage.begin(STORAGE, false);
    storage.putBytes("address", device.address.data(), device.address.size());
    storage.putString("name", device.name.c_str());
}

bool isEmpty(const Headphones::Address& address) { return address == Headphones::Address{}; }

std::string textOf(const Headphones::Address& address) {
    char text[18];
    snprintf(text, sizeof(text), "%02x:%02x:%02x:%02x:%02x:%02x", address[0], address[1], address[2], address[3], address[4],
             address[5]);
    return text;
}

Headphones::Address addressOf(const esp_bd_addr_t bytes) {
    Headphones::Address address;
    std::copy_n(bytes, address.size(), address.begin());
    return address;
}

std::string nameIn(uint8_t* extendedData) {
    for (const auto type : {ESP_BT_EIR_TYPE_CMPL_LOCAL_NAME, ESP_BT_EIR_TYPE_SHORT_LOCAL_NAME}) {
        uint8_t length = 0;
        const uint8_t* name = esp_bt_gap_resolve_eir_data(extendedData, type, &length);
        if (name) return std::string(reinterpret_cast<const char*>(name), length);
    }
    return "";
}
}  // namespace

Headphones* Headphones::instance = nullptr;

Headphones::Headphones(Render render) : render(render) { instance = this; }

bool Headphones::begin() {
    if (isOn) return true;
    if (isEmpty(last.address)) last = readSaved();
    isOn = startStack();
    return isOn;
}

bool Headphones::startStack() {
    if (!btStartMode(BT_MODE_CLASSIC_BT)) return false;
    esp_bluedroid_config_t config = BT_BLUEDROID_INIT_CONFIG_DEFAULT();
    if (esp_bluedroid_init_with_cfg(&config) != ESP_OK || esp_bluedroid_enable() != ESP_OK) return false;

    esp_bt_gap_register_callback(onGap);
    esp_bt_gap_set_device_name(NAME);
    // It has no keyboard, so new headphones pair without asking for a code. Old ones use 0000
    esp_bt_io_cap_t noKeyboard = ESP_BT_IO_CAP_NONE;
    esp_bt_gap_set_security_param(ESP_BT_SP_IOCAP_MODE, &noKeyboard, sizeof(noKeyboard));
    esp_bt_pin_code_t pin = {'0', '0', '0', '0'};
    esp_bt_gap_set_pin(ESP_BT_PIN_TYPE_FIXED, 4, pin);

    // The remote control has to be ready before the sound
    esp_avrc_ct_init();
    esp_avrc_tg_register_callback(onRemote);
    esp_avrc_tg_init();
    esp_avrc_psth_bit_mask_t buttons = {};
    for (const auto command : {ESP_AVRC_PT_CMD_PLAY, ESP_AVRC_PT_CMD_PAUSE, ESP_AVRC_PT_CMD_STOP, ESP_AVRC_PT_CMD_FORWARD,
                               ESP_AVRC_PT_CMD_BACKWARD}) {
        esp_avrc_psth_bit_mask_operation(ESP_AVRC_BIT_MASK_OP_SET, &buttons, command);
    }
    esp_avrc_tg_set_psth_cmd_filter(ESP_AVRC_PSTH_FILTER_SUPPORTED_CMD, &buttons);

    esp_a2d_register_callback(onSound);
    esp_a2d_source_register_data_callback(onNeedSound);
    if (esp_a2d_source_init() != ESP_OK) return false;

    // Known headphones can connect by themselves when they are turned on, but nobody else sees it
    esp_bt_gap_set_scan_mode(ESP_BT_CONNECTABLE, ESP_BT_NON_DISCOVERABLE);
    return true;
}

void Headphones::end() {
    if (!isOn) return;
    isOn = false;
    shouldPlay = wantsConnection = false;
    esp_bt_gap_cancel_discovery();
    esp_bt_gap_set_scan_mode(ESP_BT_NON_CONNECTABLE, ESP_BT_NON_DISCOVERABLE);

    Link now;
    Address address;
    {
        const Lock lock(mutex);
        now = link;
        address = linkAddress;
    }
    if (now != Link::Down) {
        esp_a2d_source_disconnect(address.data());
        for (const uint32_t since = millis(); now != Link::Down && millis() - since < TURN_OFF_TIMEOUT_MS; delay(20)) {
            const Lock lock(mutex);
            now = link;
        }
    }
    esp_a2d_source_deinit();
    esp_avrc_tg_deinit();
    esp_avrc_ct_deinit();
    delay(100);  // they finish in their own task and do not say when
    esp_bluedroid_disable();
    esp_bluedroid_deinit();
    btStop();

    const Lock lock(mutex);
    isSearching = isSoundOpen = isCommandPending = hasJustConnected = wasLost = false;
    link = Link::Down;
    button = Button::None;
}

void Headphones::search() {
    if (!isOn) return;
    wantsConnection = false;
    const Lock lock(mutex);
    if (isSearching) return;
    devices.clear();
    isSearching = esp_bt_gap_start_discovery(ESP_BT_INQ_MODE_GENERAL_INQUIRY, SEARCH_LENGTH, 0) == ESP_OK;
}

std::vector<Headphones::Device> Headphones::found() const {
    const Lock lock(mutex);
    return devices;
}

void Headphones::connect(const Device& device) {
    if (!isOn) return;
    wanted = device;
    wantsConnection = true;
    wantedSince = millis();
    openedAt = 0;
}

bool Headphones::connectLast() {
    if (!isOn || isEmpty(last.address)) return false;
    connect(last);
    return true;
}

Headphones::State Headphones::state() const {
    if (!isOn) return State::Off;
    const Lock lock(mutex);
    if (link == Link::Up && !wantsConnection) return State::Connected;
    if (wantsConnection || link == Link::Opening) return State::Connecting;
    return isSearching ? State::Searching : State::Idle;
}

Headphones::Button Headphones::readButton() {
    const Lock lock(mutex);
    return std::exchange(button, Button::None);
}

void Headphones::update() {
    if (!isOn) return;
    const uint32_t now = millis();
    rememberConnected();
    keepConnection(now);
    keepSound(now);
}

void Headphones::rememberConnected() {
    bool connected, lost;
    Device device;
    {
        const Lock lock(mutex);
        connected = std::exchange(hasJustConnected, false);
        lost = std::exchange(wasLost, false);
        device.address = linkAddress;
        for (const Device& other : devices) {
            if (other.address == device.address) device.name = other.name;
        }
    }
    if (connected) {
        wantsConnection = false;
        if (device.address != last.address) {
            if (device.name.empty()) device.name = textOf(device.address);
            last = device;
            save(last);
        }
    } else if (lost && !wantsConnection) {
        connectLast();
    }
}

/** Takes the steps to get to the wanted headphones, whatever it was doing before. */
void Headphones::keepConnection(uint32_t now) {
    if (!wantsConnection) return;
    bool searching;
    Link current;
    Address connected;
    {
        const Lock lock(mutex);
        searching = isSearching;
        current = link;
        connected = linkAddress;
    }
    if (now - wantedSince >= CONNECT_TIMEOUT_MS + GIVE_UP_MS) {
        // The Bluetooth task never answered
        wantsConnection = false;
        const Lock lock(mutex);
        if (link != Link::Up) link = Link::Down;
    } else if (current == Link::Up) {
        if (connected == wanted.address) {
            wantsConnection = false;
            return;
        }
        const Lock lock(mutex);
        link = Link::Closing;
        esp_a2d_source_disconnect(connected.data());
    } else if (current == Link::Down) {
        if (now - wantedSince >= CONNECT_TIMEOUT_MS) {
            wantsConnection = false;
        } else if (openedAt && now - openedAt < RETRY_MS) {
            return;
        } else if (searching) {
            openedAt = now;
            esp_bt_gap_cancel_discovery();
        } else {
            openedAt = now;
            const Lock lock(mutex);
            if (link == Link::Down && esp_a2d_source_connect(wanted.address.data()) == ESP_OK) link = Link::Opening;
        }
    }
}

/** Opens or closes the sound channel until it is as it should be. */
void Headphones::keepSound(uint32_t now) {
    const Lock lock(mutex);
    if (link != Link::Up || isSoundOpen == shouldPlay) return;
    if (now - commandAt < (isCommandPending ? COMMAND_TIMEOUT_MS : RETRY_MS / 4)) return;
    commandAt = now;
    isCommandPending = esp_a2d_media_ctrl(shouldPlay ? ESP_A2D_MEDIA_CTRL_CHECK_SRC_RDY : ESP_A2D_MEDIA_CTRL_SUSPEND) == ESP_OK;
}

void Headphones::onGap(esp_bt_gap_cb_event_t event, esp_bt_gap_cb_param_t* param) {
    switch (event) {
        case ESP_BT_GAP_DISC_RES_EVT:
            instance->addFound(param);
            break;
        case ESP_BT_GAP_DISC_STATE_CHANGED_EVT: {
            const Lock lock(instance->mutex);
            instance->isSearching = param->disc_st_chg.state == ESP_BT_GAP_DISCOVERY_STARTED;
            break;
        }
        case ESP_BT_GAP_CFM_REQ_EVT:
            esp_bt_gap_ssp_confirm_reply(param->cfm_req.bda, true);
            break;
        default:
            break;
    }
}

void Headphones::addFound(const esp_bt_gap_cb_param_t* param) {
    Device device;
    device.address = addressOf(param->disc_res.bda);
    bool isAudio = false;
    for (int i = 0; i < param->disc_res.num_prop; i++) {
        const esp_bt_gap_dev_prop_t& property = param->disc_res.prop[i];
        if (property.type == ESP_BT_GAP_DEV_PROP_COD) {
            const uint32_t kind = *static_cast<const uint32_t*>(property.val);
            isAudio = esp_bt_gap_is_valid_cod(kind) && esp_bt_gap_get_cod_major_dev(kind) == ESP_BT_COD_MAJOR_DEV_AV;
        } else if (property.type == ESP_BT_GAP_DEV_PROP_BDNAME) {
            const char* name = static_cast<const char*>(property.val);
            device.name.assign(name, strnlen(name, property.len));
        } else if (property.type == ESP_BT_GAP_DEV_PROP_EIR && device.name.empty()) {
            device.name = nameIn(static_cast<uint8_t*>(property.val));
        }
    }
    if (!isAudio) return;

    // The same headphones answer several times, and the name may come later
    const Lock lock(mutex);
    const auto known = std::find_if(devices.begin(), devices.end(), [&](const Device& d) { return d.address == device.address; });
    if (known == devices.end()) devices.push_back(device);
    else if (!device.name.empty()) known->name = device.name;
}

void Headphones::onSound(esp_a2d_cb_event_t event, esp_a2d_cb_param_t* param) {
    switch (event) {
        case ESP_A2D_CONNECTION_STATE_EVT:
            instance->linkChanged(param);
            break;
        case ESP_A2D_AUDIO_STATE_EVT: {
            const Lock lock(instance->mutex);
            instance->isSoundOpen = param->audio_stat.state == ESP_A2D_AUDIO_STATE_STARTED;
            break;
        }
        case ESP_A2D_MEDIA_CTRL_ACK_EVT:
            instance->commandDone(param);
            break;
        default:
            break;
    }
}

void Headphones::linkChanged(const esp_a2d_cb_param_t* param) {
    const Lock lock(mutex);
    const Link before = link;
    switch (param->conn_stat.state) {
        case ESP_A2D_CONNECTION_STATE_CONNECTED:
            link = Link::Up;
            linkAddress = addressOf(param->conn_stat.remote_bda);
            hasJustConnected = true;
            break;
        case ESP_A2D_CONNECTION_STATE_CONNECTING:
            link = Link::Opening;
            break;
        case ESP_A2D_CONNECTION_STATE_DISCONNECTING:
            link = Link::Closing;
            break;
        case ESP_A2D_CONNECTION_STATE_DISCONNECTED:
            link = Link::Down;
            // Out of range or without battery. If they were turned off, there is no need to look for them
            wasLost = before != Link::Opening && param->conn_stat.disc_rsn == ESP_A2D_DISC_RSN_ABNORMAL;
            break;
    }
    if (link != Link::Up) isSoundOpen = isCommandPending = false;
}

void Headphones::commandDone(const esp_a2d_cb_param_t* param) {
    const Lock lock(mutex);
    const auto& answer = param->media_ctrl_stat;
    isCommandPending = false;
    if (answer.status != ESP_A2D_MEDIA_CTRL_ACK_SUCCESS) return;
    if (answer.cmd == ESP_A2D_MEDIA_CTRL_CHECK_SRC_RDY) {
        isCommandPending = esp_a2d_media_ctrl(ESP_A2D_MEDIA_CTRL_START) == ESP_OK;
    } else if (answer.cmd == ESP_A2D_MEDIA_CTRL_START) {
        isSoundOpen = true;
    } else if (answer.cmd == ESP_A2D_MEDIA_CTRL_SUSPEND) {
        isSoundOpen = false;
    }
}

void Headphones::onRemote(esp_avrc_tg_cb_event_t event, esp_avrc_tg_cb_param_t* param) {
    if (event != ESP_AVRC_TG_PASSTHROUGH_CMD_EVT || param->psth_cmd.key_state != 0) return;  // 0 is pressed
    Button pressed;
    switch (param->psth_cmd.key_code) {
        case ESP_AVRC_PT_CMD_PLAY: pressed = Button::Play; break;
        case ESP_AVRC_PT_CMD_PAUSE:
        case ESP_AVRC_PT_CMD_STOP: pressed = Button::Pause; break;
        case ESP_AVRC_PT_CMD_FORWARD: pressed = Button::Next; break;
        case ESP_AVRC_PT_CMD_BACKWARD: pressed = Button::Previous; break;
        default: return;
    }
    const Lock lock(instance->mutex);
    instance->button = pressed;
}

int32_t Headphones::onNeedSound(uint8_t* data, int32_t length) {
    if (!data || length <= 0) return 0;  // it asks to discard what was left: there is nothing kept here
    instance->render(reinterpret_cast<AudioFrame*>(data), length / sizeof(AudioFrame));
    return length;
}
