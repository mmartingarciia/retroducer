#pragma once

#include <array>
#include <memory>
#include <string>
#include <vector>

#include "Library.h"
#include "View.h"

/** Which page is open and which row is chosen. Says what the user asked for, but App is the one that does it. */
class Menu {
public:
    enum class Page { Main, Albums, Tracks, Settings, Headphones, Playing, Receiving };
    enum class Action {
        None,
        PlayAlbum,  // album() from track()
        PlayEverything,
        Receive,
        ChangeWifi,
        StopReceiving,
        OpenHeadphones,
        SearchHeadphones,
        ConnectHeadphones,  // the number headphones()
    };

    explicit Menu(const Library& library) : library(library) {}

    void turn(int steps);
    Action click();
    /** Goes back, or opens the menu from what is playing. */
    Action hold();

    Page page() const { return current; }
    void open(Page page);

    /** Without music there is nothing to go back to from the main page. */
    void setHasMusic(bool value) { hasMusic = value; }

    void setBattery(int level) { battery = level; }

    struct HeadphoneList {
        std::vector<std::string> names;
        bool isSearching = false;
        std::string connectedTo;
    };
    void setHeadphones(HeadphoneList list);

    const Album& album() const { return library.albums()[selected(Page::Albums)]; }
    int track() const;
    size_t headphones() const { return selected(Page::Headphones); }

    /** Fills the view if the page is a list. */
    void show(View& view) const;

private:
    static constexpr size_t PAGES = 7;

    size_t selected(Page page) const { return positions[static_cast<size_t>(page)]; }
    size_t& selected(Page page) { return positions[static_cast<size_t>(page)]; }
    size_t size() const;
    size_t rowsThatFit() const;
    View::Row row(size_t index) const;
    void refresh();

    const Library& library;
    Page current = Page::Main;
    bool hasMusic = false;
    int battery = -1;
    std::array<size_t, PAGES> positions{};
    HeadphoneList found;

    // Tracks come from the card, so the rows are read once and not every time they are drawn
    std::unique_ptr<TrackList> tracks;
    size_t first = 0;
    std::vector<View::Row> visible;
};
