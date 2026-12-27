import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { CdkDrag, CdkDropList, type CdkDragDrop } from '@angular/cdk/drag-drop';
import { PlayerService } from '../../services/player.service';
import type { Track } from '../../types/track';
import { QueuePanel } from './queue-panel';

const track = (title: string) => ({ id: title, title, duration: 60 }) as Track;

describe('QueuePanel', () => {
  function setup() {
    const player = {
      upcoming: signal([track('Uno'), track('Dos'), track('Tres')]),
      skip: vi.fn(),
      moveInQueue: vi.fn(),
      removeFromQueue: vi.fn(),
    };
    TestBed.configureTestingModule({ providers: [{ provide: PlayerService, useValue: player }] });
    const fixture = TestBed.createComponent(QueuePanel);
    fixture.detectChanges();
    const drag = (from: number, to: number, meanwhile = () => {}) => {
      const rows = fixture.debugElement.queryAll(By.directive(CdkDrag));
      rows[from].triggerEventHandler('cdkDragStarted');
      meanwhile();
      const drop = { previousIndex: from, currentIndex: to } as CdkDragDrop<unknown>;
      fixture.debugElement
        .query(By.directive(CdkDropList))
        .triggerEventHandler('cdkDropListDropped', drop);
    };
    return { player, page: fixture.nativeElement as HTMLElement, drag };
  }

  it('la X quita el tema sin saltar hasta él', () => {
    const { player, page } = setup();
    page.querySelector<HTMLElement>('[aria-label="Quitar Dos de la cola"]')!.click();
    expect(player.removeFromQueue).toHaveBeenCalledWith(2);
    expect(player.skip).not.toHaveBeenCalled();
  });

  it('mueve el tema arrastrado, salvo que la cola haya avanzado mientras tanto', () => {
    const { player, drag } = setup();
    drag(2, 0);
    expect(player.moveInQueue).toHaveBeenCalledExactlyOnceWith(3, 1);
    drag(1, 0, () => player.upcoming.update((tracks) => tracks.slice(1)));
    expect(player.moveInQueue).toHaveBeenCalledOnce();
  });
});
