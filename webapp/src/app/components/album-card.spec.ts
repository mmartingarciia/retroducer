import { TestBed } from '@angular/core/testing';
import { AlbumCard } from './album-card';

describe('AlbumCard', () => {
  function setup() {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(AlbumCard);
    fixture.componentRef.setInput('album', {
      id: 'x', title: 'Peer Gynt', artist: 'Grieg', year: null, cover: null, tracks: [],
    });
    fixture.detectChanges();
    const events: string[] = [];
    fixture.componentInstance.open.subscribe(() => events.push('open'));
    fixture.componentInstance.play.subscribe(() => events.push('play'));
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    const click = (detail: number) => button.dispatchEvent(new MouseEvent('click', { detail }));
    return { events, click };
  }

  afterEach(() => vi.useRealTimers());

  it('un clic abre el álbum', () => {
    const { events, click } = setup();
    click(1);
    vi.advanceTimersByTime(300);
    expect(events).toEqual(['open']);
  });

  it('doble clic lo reproduce sin abrirlo', () => {
    const { events, click } = setup();
    click(1);
    click(2);
    vi.advanceTimersByTime(300);
    expect(events).toEqual(['play']);
  });
});
