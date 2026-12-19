import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Setlist } from '../../Models/setlist.model';
import { SetlistService } from '../../services/setlist.service';

const SETLISTS_CACHE_KEY = 'keysheet_setlists_cache_v1';

@Component({
  selector: 'app-setlist-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './setlist-list.component.html',
})
export class SetlistListComponent implements OnInit {
  setlists: Setlist[] = [];
  isLoading: boolean = true;

  constructor(private setlistService: SetlistService) {}

  ngOnInit(): void {
    this.loadFromCache();
    this.loadSetlists();
  }

  private loadFromCache(): void {
    try {
      const raw = localStorage.getItem(SETLISTS_CACHE_KEY);
      if (raw) {
        const cached: Setlist[] = JSON.parse(raw);
        if (Array.isArray(cached) && cached.length > 0) {
          this.setlists = cached;
          this.isLoading = false;
        }
      }
    } catch {
      // Ignore malformed cache
    }
  }

  private saveToCache(setlists: Setlist[]): void {
    try {
      localStorage.setItem(SETLISTS_CACHE_KEY, JSON.stringify(setlists));
    } catch {
      // Ignore storage quota errors
    }
  }

  loadSetlists(): void {
    if (this.setlists.length === 0) {
      this.isLoading = true;
    }
    this.setlistService.getAllSetlists().subscribe({
      next: (data) => {
        this.setlists = data;
        this.saveToCache(data);
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading setlists', err);
        this.isLoading = false;
      }
    });
  }

  deleteSetlist(id: number, event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    if (confirm('Are you sure you want to delete this setlist?')) {
      this.setlistService.deleteSetlist(id).subscribe({
        next: () => {
          this.setlists = this.setlists.filter(s => s.id !== id);
          this.saveToCache(this.setlists);
        },
        error: (err) => console.error('Error deleting setlist', err)
      });
    }
  }
}
