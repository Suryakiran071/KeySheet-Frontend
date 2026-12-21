import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SongRequest } from '../../Models/song.model';
import { SongService } from '../../services/song.service';

@Component({
  selector: 'app-song-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './song-form.component.html',
})
export class SongFormComponent implements OnInit {
  isEditMode: boolean = false;
  songId?: number;
  isLoading: boolean = false;

  song: SongRequest = {
    title: '',
    artist: '',
    originalKey: 'C',
    keyType: 'Major',
    bpm: 90,
    genre: 'Bollywood',
    duration: '',
    timeSignature: '4/4',
    lyricsAndChords: '',
    notes: ''
  };

  keys: string[] = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  keyTypes: string[] = ['Major', 'Minor'];
  timeSignatures: string[] = ['4/4', '3/4', '6/8', '2/4', '5/4', '7/8'];
  genres: string[] = ['Bollywood', 'Pop', 'Rock', 'Acoustic', 'Jazz', 'Classical', 'Worship', 'Other'];
  tones: string[] = ['Grand Piano', 'Warm Pad', 'Rhodes EP', 'Strings', 'Organ', 'Synth Lead'];

  constructor(
    private songService: SongService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const idParam = params.get('id');
      if (idParam) {
        this.isEditMode = true;
        this.songId = Number(idParam);
        this.loadSong(this.songId);
      } else {
        this.isEditMode = false;
        this.songId = undefined;
      }
    });
  }

  private applySongData(data: any): void {
    this.song = {
      title: data.title || '',
      artist: data.artist || '',
      originalKey: data.originalKey || 'C',
      keyType: data.keyType || 'Major',
      bpm: data.bpm ?? 90,
      genre: data.genre || 'Bollywood',
      duration: data.duration || '',
      timeSignature: data.timeSignature || '4/4',
      lyricsAndChords: data.lyricsAndChords || '',
      notes: data.notes || ''
    };
  }

  private loadCachedSong(id: number): boolean {
    try {
      const direct = localStorage.getItem(`keysheet_song_${id}`);
      if (direct) {
        this.applySongData(JSON.parse(direct));
        return true;
      }
      const listRaw = localStorage.getItem('keysheet_songs_cache_v1');
      if (listRaw) {
        const list = JSON.parse(listRaw);
        const found = Array.isArray(list) ? list.find((s: any) => Number(s.id) === id) : null;
        if (found) {
          this.applySongData(found);
          return true;
        }
      }
    } catch {
      // Ignore malformed cache
    }
    return false;
  }

  private updateSongCaches(saved: any): void {
    try {
      localStorage.setItem(`keysheet_song_${saved.id}`, JSON.stringify(saved));
      const listRaw = localStorage.getItem('keysheet_songs_cache_v1');
      if (listRaw) {
        const list = JSON.parse(listRaw);
        if (Array.isArray(list)) {
          const idx = list.findIndex((s: any) => Number(s.id) === Number(saved.id));
          if (idx >= 0) {
            list[idx] = saved;
          } else {
            list.unshift(saved);
          }
          localStorage.setItem('keysheet_songs_cache_v1', JSON.stringify(list));
        }
      }
    } catch {
      // Ignore storage quota errors
    }
  }

  loadSong(id: number): void {
    const hasCache = this.loadCachedSong(id);
    this.isLoading = !hasCache;

    this.songService.getSongById(id).subscribe({
      next: (data) => {
        this.applySongData(data);
        this.updateSongCaches(data);
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading song for edit', err);
        this.isLoading = false;
      }
    });
  }

  onSubmit(): void {
    if (!this.song.title || !this.song.artist) {
      alert('Title and Artist are required!');
      return;
    }

    this.isLoading = true;

    if (this.isEditMode && this.songId) {
      this.songService.updateSong(this.songId, this.song).subscribe({
        next: (updated) => {
          this.updateSongCaches(updated);
          this.router.navigate(['/songs', updated.id]);
        },
        error: (err) => {
          console.error('Error updating song', err);
          this.isLoading = false;
        }
      });
    } else {
      this.songService.createSong(this.song).subscribe({
        next: (created) => {
          this.updateSongCaches(created);
          this.router.navigate(['/songs', created.id]);
        },
        error: (err) => {
          console.error('Error creating song', err);
          this.isLoading = false;
        }
      });
    }
  }

  insertSnippet(snippet: string, textarea?: HTMLTextAreaElement): void {
    const text = this.song.lyricsAndChords || '';
    if (!textarea) {
      const prefix = text.length > 0 && !text.endsWith('\n') ? '\n' : '';
      this.song.lyricsAndChords = `${text}${prefix}${snippet}\n`;
      return;
    }

    const pos = textarea.selectionStart ?? text.length;
    const before = text.substring(0, pos);
    const after = text.substring(pos);
    const leadingNewline = before.length > 0 && !before.endsWith('\n') ? '\n' : '';
    const trailingNewline = after.length > 0 && !after.startsWith('\n') ? '\n' : (after.length === 0 ? '\n' : '');
    const inserted = `${leadingNewline}${snippet}${trailingNewline}`;

    this.song.lyricsAndChords = before + inserted + after;
    const newPos = pos + inserted.length;
    setTimeout(() => {
      this.scrollTextareaToCursor(textarea, newPos);
    });
  }

  private scrollTextareaToCursor(textarea: HTMLTextAreaElement, pos: number): void {
    textarea.setSelectionRange(pos, pos);
    // Re-focusing forces the browser to scroll the caret into the visible textarea viewport
    textarea.blur();
    textarea.focus();
    if (pos >= textarea.value.length - 1) {
      textarea.scrollTop = textarea.scrollHeight;
    }
  }

  onEditorKeydown(event: KeyboardEvent, textarea: HTMLTextAreaElement): void {
    if (!event.altKey || event.ctrlKey || event.metaKey) return;

    const key = event.key.toLowerCase();
    const shortcuts: Record<string, () => void> = {
      'c': () => this.wrapChord(textarea),
      'i': () => this.insertSnippet('# Intro', textarea),
      'v': () => this.insertSnippet('# Verse', textarea),
      'p': () => this.insertSnippet('# Pre-Chorus', textarea),
      'h': () => this.insertSnippet('# Chorus', textarea),
      'b': () => this.insertSnippet('# Bridge', textarea),
    };

    if (shortcuts[key]) {
      event.preventDefault();
      shortcuts[key]();
    }
  }

  insertTone(tone: string, textarea: HTMLTextAreaElement): void {
    const text = this.song.lyricsAndChords || '';
    const pos = textarea.selectionStart ?? text.length;
    const lineStart = text.lastIndexOf('\n', pos - 1) + 1;
    const lineEndIdx = text.indexOf('\n', pos);
    const lineEnd = lineEndIdx === -1 ? text.length : lineEndIdx;
    const currentLine = text.substring(lineStart, lineEnd);

    if (currentLine.trim().startsWith('#')) {
      const pipeIdx = currentLine.indexOf('|');
      const baseLine = pipeIdx >= 0 ? currentLine.substring(0, pipeIdx).trimEnd() : currentLine.trimEnd();
      const updatedLine = `${baseLine} | ${tone}`;
      this.song.lyricsAndChords = text.substring(0, lineStart) + updatedLine + text.substring(lineEnd);
    } else {
      const insert = ` | ${tone}`;
      this.song.lyricsAndChords = text.substring(0, pos) + insert + text.substring(pos);
    }
    textarea.focus();
  }

  wrapChord(textarea: HTMLTextAreaElement): void {
    const text = this.song.lyricsAndChords || '';
    const start = textarea.selectionStart ?? text.length;
    const end = textarea.selectionEnd ?? start;
    const selected = text.substring(start, end);
    const replacement = selected ? `[${selected}]` : '[C]';

    this.song.lyricsAndChords = text.substring(0, start) + replacement + text.substring(end);
    setTimeout(() => {
      const selStart = !selected ? start + 1 : start + replacement.length;
      const selEnd = !selected ? start + 2 : start + replacement.length;
      textarea.setSelectionRange(selStart, selEnd);
      textarea.blur();
      textarea.focus();
    });
  }

  private sectionColors: Record<string, string> = {
    'intro':      'bg-violet-950 text-violet-300 border-violet-700/60',
    'verse':      'bg-sky-950 text-sky-300 border-sky-700/60',
    'prechorus':  'bg-amber-950 text-amber-300 border-amber-700/60',
    'pre-chorus': 'bg-amber-950 text-amber-300 border-amber-700/60',
    'chorus':     'bg-emerald-950 text-emerald-300 border-emerald-700/60',
    'bridge':     'bg-rose-950 text-rose-300 border-rose-700/60',
    'outro':      'bg-slate-800 text-slate-300 border-slate-600/60',
    'interlude':  'bg-purple-950 text-purple-300 border-purple-700/60',
    'solo':       'bg-orange-950 text-orange-300 border-orange-700/60',
  };

  // Parses ChordPro "[G]Lyrics" and "# Section | Tone" into styled HTML
  formatPreview(text?: string): string {
    if (!text) return '<span class="text-slate-500 italic">Live preview will appear here...</span>';

    const lines = text.split('\n');
    const result: string[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();

      // Check if it's a section header (# Intro, # Chorus | Warm Pad, etc.)
      if (trimmed.startsWith('#')) {
        const raw = trimmed.replace(/^#+\s*/, '');
        const pipeIndex = raw.indexOf('|');
        let label = raw;
        let tone = '';
        if (pipeIndex >= 0) {
          label = raw.substring(0, pipeIndex).trim();
          tone = raw.substring(pipeIndex + 1).trim();
        }
        const key = label.toLowerCase().replace(/\s+\d+$/, '').replace(/[\s-]/g, '');
        const colorClass = this.sectionColors[key] || 'bg-slate-800 text-slate-300 border-slate-600/60';
        const toneHtml = tone
          ? `<span class="ml-2 text-xs font-medium text-emerald-400/90 font-sans">· ${tone}</span>`
          : '';

        // Remove any blank gap spacer directly preceding this section header
        while (result.length > 0 && result[result.length - 1] === '<div class="h-3"></div>') {
          result.pop();
        }

        const topMargin = result.length === 0 ? 'mt-0' : 'mt-4';
        result.push(`<div class="${topMargin} mb-1.5 flex items-center flex-wrap gap-1"><span class="inline-block font-bold text-xs uppercase tracking-widest px-3 py-0.5 rounded-md border ${colorClass}">◆ ${label}</span>${toneHtml}</div>`);

        // Skip any blank lines immediately following the section header
        while (i + 1 < lines.length && !lines[i + 1].trim()) {
          i++;
        }
        continue;
      }

      // If it's a blank line
      if (!trimmed) {
        // Add at most one compact gap spacer between stanzas
        if (result.length > 0 && result[result.length - 1] !== '<div class="h-3"></div>') {
          result.push('<div class="h-3"></div>');
        }
        continue;
      }

      // Plain lyric line without chords
      if (!line.includes('[')) {
        result.push(`<div class="text-zinc-300 leading-tight whitespace-pre mb-2">${line}</div>`);
        continue;
      }

      // Chord-above-lyrics rendering without splitting words
      let chordRow = '';
      let lyricRow = '';

      const beforeFirst = line.match(/^([^[]+)\[/);
      if (beforeFirst) {
        const prefix = beforeFirst[1];
        chordRow += ' '.repeat(prefix.length);
        lyricRow += prefix;
      }

      const regex = /\[([^\]]+)\]([^[]*)/g;
      let match;
      while ((match = regex.exec(line)) !== null) {
        const chord = match[1];
        const lyric = match[2] ?? '';
        const width = lyric.length > 0 ? Math.max(chord.length, lyric.length) : chord.length + 1;
        chordRow += chord.padEnd(width);
        lyricRow += lyric.padEnd(width);
      }

      result.push(`<div class="mb-2"><div class="text-amber-400 font-bold text-xs leading-none whitespace-pre">${chordRow}</div><div class="text-zinc-200 leading-tight whitespace-pre">${lyricRow}</div></div>`);
    }

    return result.join('');
  }
}