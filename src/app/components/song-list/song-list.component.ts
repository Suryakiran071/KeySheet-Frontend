import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Song } from '../../Models/song.model';
import { SongService } from '../../services/song.service';

const SONGS_CACHE_KEY = 'keysheet_songs_cache_v1';

@Component({
  selector: 'app-song-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './song-list.component.html',
})
export class SongListComponent implements OnInit, OnDestroy {
  allSongs: Song[] = [];
  songs: Song[] = [];
  searchQuery: string = '';
  selectedKey: string = '';
  selectedGenre: string = '';
  isLoading: boolean = true;
  isSyncing: boolean = false;
  isSlowLoad: boolean = false;
  private slowTimer: any;

  keys: string[] = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  genres: string[] = ['Bollywood', 'Pop', 'Rock', 'Acoustic', 'Jazz', 'Classical', 'Worship', 'Other'];

  constructor(private songService: SongService) {}

  ngOnInit(): void {
    this.loadFromCache();
    this.loadSongs();
  }

  ngOnDestroy(): void {
    if (this.slowTimer) {
      clearTimeout(this.slowTimer);
    }
  }

  private loadFromCache(): void {
    try {
      const raw = localStorage.getItem(SONGS_CACHE_KEY);
      if (raw) {
        const cached: Song[] = JSON.parse(raw);
        if (Array.isArray(cached) && cached.length > 0) {
          this.allSongs = cached;
          this.applyFilters();
          this.isLoading = false;
        }
      }
    } catch {
      // Ignore malformed cache
    }
  }

  private saveToCache(songs: Song[]): void {
    try {
      localStorage.setItem(SONGS_CACHE_KEY, JSON.stringify(songs));
    } catch {
      // Ignore storage quota errors
    }
  }

  loadSongs(): void {
    if (this.allSongs.length === 0) {
      this.isLoading = true;
    }
    this.isSyncing = true;
    this.isSlowLoad = false;

    if (this.slowTimer) clearTimeout(this.slowTimer);
    this.slowTimer = setTimeout(() => {
      if (this.isLoading || this.isSyncing) {
        this.isSlowLoad = true;
      }
    }, 3000);

    this.songService.getAllSongs().subscribe({
      next: (data: Song[]) => {
        this.allSongs = data;
        this.saveToCache(data);
        this.applyFilters();
        this.isLoading = false;
        this.isSyncing = false;
        this.isSlowLoad = false;
        clearTimeout(this.slowTimer);
      },
      error: (err: any) => {
        console.error('Error loading songs', err);
        this.isLoading = false;
        this.isSyncing = false;
        this.isSlowLoad = false;
        clearTimeout(this.slowTimer);
      }
    });
  }

  applyFilters(): void {
    const q = this.searchQuery.trim().toLowerCase();
    this.songs = this.allSongs.filter(song => {
      const matchesQuery =
        !q ||
        song.title?.toLowerCase().includes(q) ||
        song.artist?.toLowerCase().includes(q);
      const matchesKey = !this.selectedKey || song.originalKey === this.selectedKey;
      const matchesGenre = !this.selectedGenre || song.genre === this.selectedGenre;
      return matchesQuery && matchesKey && matchesGenre;
    });
  }

  hasActiveFilters(): boolean {
    return !!(this.searchQuery.trim() || this.selectedKey || this.selectedGenre);
  }

  resetFilters(): void {
    this.searchQuery = '';
    this.selectedKey = '';
    this.selectedGenre = '';
    this.applyFilters();
  }

  deleteSong(id: number, event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    if (confirm('Delete this song from your songbook?')) {
      this.songService.deleteSong(id).subscribe({
        next: () => {
          this.allSongs = this.allSongs.filter(s => s.id !== id);
          this.saveToCache(this.allSongs);
          this.applyFilters();
        },
        error: (err) => console.error('Error deleting song', err)
      });
    }
  }
}
