#include "Menu.h"

#include <algorithm>

namespace {
constexpr size_t ROWS = 4;
constexpr size_t ROWS_WITH_DETAIL = 3;

enum MainRow { ALBUMS, SHUFFLE, RECEIVE, SETTINGS };
const char* const MAIN[] = {"Álbumes", "Aleatorio", "Recibir música", "Configuración"};
enum SettingsRow { HEADPHONES, WIFI };
const char* const SETTINGS_ROWS[] = {"Auriculares", "WiFi"};
}  // namespace

void Menu::turn(int steps) {
    const size_t count = size();
    if (!count) return;
    size_t& position = selected(current);
    const int target = std::clamp(static_cast<int>(position) + steps, 0, static_cast<int>(count) - 1);
    if (static_cast<size_t>(target) == position) return;
    position = target;
    refresh();
}

Menu::Action Menu::click() {
    if (!size()) return Action::None;
    const size_t chosen = selected(current);
    switch (current) {
        case Page::Main:
            if (chosen == ALBUMS) open(Page::Albums);
            if (chosen == SETTINGS) open(Page::Settings);
            if (chosen == SHUFFLE) return Action::PlayEverything;
            if (chosen == RECEIVE) return Action::Receive;
            return Action::None;
        case Page::Albums:
            open(Page::Tracks);
            return Action::None;
        case Page::Tracks:
            return Action::PlayAlbum;
        case Page::Settings:
            if (chosen == WIFI) return Action::ChangeWifi;
            open(Page::Headphones);
            return Action::OpenHeadphones;
        case Page::Headphones:
            return chosen < found.names.size() ? Action::ConnectHeadphones : Action::SearchHeadphones;
        default:
            return Action::None;
    }
}

Menu::Action Menu::hold() {
    switch (current) {
        case Page::Main:
            if (hasMusic) open(Page::Playing);
            break;
        case Page::Tracks:
            open(Page::Albums);
            break;
        case Page::Headphones:
            open(Page::Settings);
            break;
        case Page::Receiving:
            open(Page::Main);
            return Action::StopReceiving;
        default:
            open(Page::Main);
    }
    return Action::None;
}

void Menu::open(Page page) {
    current = page;
    if (page == Page::Tracks) tracks = std::make_unique<TrackList>(library, album().folder);
    else tracks.reset();
    if (page == Page::Tracks || page == Page::Headphones) selected(page) = 0;
    first = 0;
    refresh();
}

void Menu::setHeadphones(HeadphoneList list) {
    found = std::move(list);
    if (current == Page::Headphones) refresh();
}

/** The first row is "Reproducir todo", which starts at the first track. */
int Menu::track() const {
    return std::max(static_cast<int>(selected(Page::Tracks)) - 1, 0);
}

size_t Menu::size() const {
    switch (current) {
        case Page::Main: return std::size(MAIN);
        case Page::Albums: return library.albums().size();
        case Page::Tracks: return tracks->size() + 1;
        case Page::Settings: return std::size(SETTINGS_ROWS);
        case Page::Headphones: return found.names.size() + (found.isSearching ? 0 : 1);
        default: return 0;
    }
}

size_t Menu::rowsThatFit() const {
    return current == Page::Albums || current == Page::Headphones ? ROWS_WITH_DETAIL : ROWS;
}

View::Row Menu::row(size_t index) const {
    switch (current) {
        case Page::Main:
            return {MAIN[index], ""};
        case Page::Albums: {
            const Album& album = library.albums()[index];
            return {album.title, album.artist};
        }
        case Page::Tracks: {
            if (!index) return {"Reproducir todo", ""};
            Track track;
            if (!tracks->read(index - 1, track)) return {"No se puede leer", ""};
            return {track.title, ""};
        }
        case Page::Settings:
            return {SETTINGS_ROWS[index], ""};
        case Page::Headphones:
            if (index < found.names.size()) return {found.names[index], "Clic para conectar"};
            return {found.connectedTo.empty() ? "Buscar" : "Buscar otros",
                    found.connectedTo.empty() ? "En modo de emparejamiento" : "Conectado a " + found.connectedTo};
        default:
            return {};
    }
}

/** Keeps the chosen row in sight, moving the list as little as possible. */
void Menu::refresh() {
    visible.clear();
    const size_t count = size();
    size_t& position = selected(current);
    position = std::min(position, count ? count - 1 : 0);
    const size_t fit = rowsThatFit();
    if (position < first) first = position;
    if (position >= first + fit) first = position - fit + 1;
    for (size_t i = first; i < std::min(first + fit, count); i++) visible.push_back(row(i));
}

void Menu::show(View& view) const {
    view.kind = View::Kind::List;
    view.rows = visible;
    view.first = first;
    view.selected = selected(current) - first;
    view.total = size();
    switch (current) {
        case Page::Main: view.heading = "Retroducer"; view.battery = battery; break;
        case Page::Albums:
            view.heading = "Álbumes";
            view.hint = "Todavía no hay música";
            break;
        case Page::Tracks: view.heading = album().title; break;
        case Page::Settings: view.heading = "Configuración"; break;
        case Page::Headphones:
            view.heading = found.isSearching ? "Buscando…" : "Auriculares";
            view.hint = "Ponelos a emparejar";
            break;
        default: break;
    }
}
