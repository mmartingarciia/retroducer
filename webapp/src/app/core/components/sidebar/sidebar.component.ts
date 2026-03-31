import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { LocalAudioService, Album } from '../../services/local-audio.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.component.html',
  styles: [`
    .sidebar-container {
      display: flex;
      flex-direction: column;
      height: 100%;
      background-color: var(--sidebar-bg);
      color: var(--text-secondary);
      font-weight: 600;
    }
    
    .nav-section {
      padding: 20px 24px;
    }
    
    .nav-item {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 12px 0;
      color: var(--text-secondary);
      text-decoration: none;
      transition: color 0.2s ease;
      cursor: pointer;
    }
    
    .nav-item:hover, .nav-item.active {
      color: var(--text-primary);
    }
    
    .nav-item i {
      font-size: 1.5rem;
    }
    
    .divider {
      height: 1px;
      background-color: var(--divider);
      margin: 0 24px;
    }
    
    .library-section {
      flex: 1;
      padding: 20px 24px;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    
    .library-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }
    
    .library-header h3 {
      font-size: 1rem;
      font-weight: 700;
      margin: 0;
      display: flex;
      align-items: center;
      gap: 12px;
    }
    
    .library-header h3 i {
      font-size: 1.5rem;
    }
    
    .album-list {
      flex: 1;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin: 0 -12px;
      padding: 0 12px;
    }
    
    .album-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px;
      border-radius: 6px;
      cursor: pointer;
      transition: background-color 0.2s ease;
    }
    
    .album-item:hover {
      background-color: var(--card-hover);
    }
    
    .album-item img {
      width: 48px;
      height: 48px;
      border-radius: 4px;
      object-fit: cover;
      flex-shrink: 0;
    }
    
    .album-info {
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    
    .album-title {
      color: var(--text-primary);
      font-size: 0.95rem;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      margin-bottom: 2px;
    }
    
    .album-artist {
      color: var(--text-secondary);
      font-size: 0.85rem;
      font-weight: 400;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  `]
})
export class SidebarComponent implements OnInit {
  library: Album[] = [];

  constructor(private audioService: LocalAudioService) {}

  ngOnInit() {
    this.audioService.getLibrary().subscribe((data: Album[]) => {
      this.library = data;
    });
  }
}
