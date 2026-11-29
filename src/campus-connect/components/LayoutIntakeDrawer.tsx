import React, { useState } from 'react';
import {
  Sliders,
  X,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  RotateCcw,
  Check,
  Layout,
  Map as MapIcon,
  Building2,
  Search,
  Layers,
  FileText,
  Send
} from 'lucide-react';

export type SectionId =
  | 'welcome_hero'
  | 'hero_search'
  | 'properties'
  | 'map_explorer'
  | 'universities_showcase';

export interface LayoutConfig {
  preset: 'search_first' | 'map_first' | 'university_first' | 'curated_showcase' | 'custom';
  sectionOrder: SectionId[];
  hiddenSections: Record<SectionId, boolean>;
  gridColumns: 2 | 3 | 4;
  showMapAlongsideGrid: boolean;
  userIntakeNotes: string;
}

export const DEFAULT_LAYOUT_CONFIG: LayoutConfig = {
  preset: 'search_first',
  sectionOrder: ['welcome_hero', 'properties', 'universities_showcase'],
  hiddenSections: {
    welcome_hero: false,
    hero_search: true,
    properties: false,
    map_explorer: false,
    universities_showcase: false
  },
  gridColumns: 3,
  showMapAlongsideGrid: false,
  userIntakeNotes: ''
};

interface LayoutIntakeDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  config: LayoutConfig;
  onChangeConfig: (config: LayoutConfig) => void;
  onSelectUniversity?: (uniId: string) => void;
}

const SECTION_LABELS: Record<SectionId, { title: string; desc: string; icon: React.FC<{ className?: string }> }> = {
  welcome_hero: {
    title: 'Architectural Finder Hero & Hubs',
    desc: 'CampusStay welcome showcase with County → University → Area quick finder',
    icon: Layout
  },
  hero_search: {
    title: 'Quick Campus Filter Bar',
    desc: 'Compact horizontal search bar, university selector, and budget/room filters',
    icon: Search
  },
  properties: {
    title: 'Cinematic Explorer & Listings Grid',
    desc: 'CampusStay Cinematic 3D coverflow stage + live listings grid',
    icon: Building2
  },
  map_explorer: {
    title: 'Interactive Map Explorer',
    desc: 'Google Maps view with pin markers, radius distances, and walking routes',
    icon: MapIcon
  },
  universities_showcase: {
    title: 'Kenyan University Campuses Hub',
    desc: 'Directory of Kenyan university campuses and estates across all 47 counties',
    icon: Layers
  }
};

export const LayoutIntakeDrawer: React.FC<LayoutIntakeDrawerProps> = ({
  isOpen,
  onClose,
  config,
  onChangeConfig
}) => {
  const [noteDraft, setNoteDraft] = useState(config.userIntakeNotes);
  const [copiedNotification, setCopiedNotification] = useState(false);

  if (!isOpen) return null;

  const moveSection = (index: number, direction: 'up' | 'down') => {
    const newOrder = [...config.sectionOrder];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newOrder.length) return;

    const temp = newOrder[index];
    newOrder[index] = newOrder[targetIndex];
    newOrder[targetIndex] = temp;

    onChangeConfig({
      ...config,
      preset: 'custom',
      sectionOrder: newOrder
    });
  };

  const toggleSectionVisibility = (id: SectionId) => {
    onChangeConfig({
      ...config,
      hiddenSections: {
        ...config.hiddenSections,
        [id]: !config.hiddenSections[id]
      }
    });
  };

  const applyPreset = (presetName: LayoutConfig['preset']) => {
    switch (presetName) {
      case 'search_first':
        onChangeConfig({
          ...config,
          preset: 'search_first',
          sectionOrder: ['welcome_hero', 'hero_search', 'properties', 'universities_showcase'],
          hiddenSections: { welcome_hero: false, hero_search: false, properties: false, map_explorer: false, universities_showcase: false },
          gridColumns: 3
        });
        break;
      case 'map_first':
        onChangeConfig({
          ...config,
          preset: 'map_first',
          sectionOrder: ['welcome_hero', 'map_explorer', 'properties', 'universities_showcase'],
          hiddenSections: { welcome_hero: false, hero_search: true, properties: false, map_explorer: false, universities_showcase: false },
          gridColumns: 3
        });
        break;
      case 'university_first':
        onChangeConfig({
          ...config,
          preset: 'university_first',
          sectionOrder: ['universities_showcase', 'welcome_hero', 'properties', 'hero_search'],
          hiddenSections: { welcome_hero: false, hero_search: false, properties: false, map_explorer: false, universities_showcase: false },
          gridColumns: 3
        });
        break;
      case 'curated_showcase':
        onChangeConfig({
          ...config,
          preset: 'curated_showcase',
          sectionOrder: ['welcome_hero', 'properties', 'universities_showcase'],
          hiddenSections: { welcome_hero: false, hero_search: true, properties: false, map_explorer: false, universities_showcase: false },
          gridColumns: 2
        });
        break;
    }
  };

  const handleSaveNotes = () => {
    onChangeConfig({
      ...config,
      userIntakeNotes: noteDraft
    });
    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 2200);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0D0F0C]/75 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-[#242722] text-[#F4EFE6] border-l border-[#F4EFE6]/15 h-full overflow-y-auto shadow-2xl flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-[#F4EFE6]/12 flex items-center justify-between sticky top-0 bg-[#1A1C18]/95 backdrop-blur-md z-10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#C9894B] flex items-center justify-center text-[#1A1C18]">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#F4EFE6]">
                Display & Grid Preferences
              </h2>
              <p className="text-xs text-[#B8B1A5]">
                Adjust CampusStay grid density, section presets & layout notes
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#B8B1A5] hover:text-[#F4EFE6] hover:bg-[#2E322B] transition-colors cursor-pointer"
            aria-label="Close layout manager"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-6 flex-1">
          {/* Quick Layout Presets */}
          <div>
            <h3 className="text-xs uppercase tracking-wider font-semibold text-[#F4EFE6] mb-3 flex items-center gap-2">
              <Layout className="w-3.5 h-3.5 text-[#C9894B]" />
              <span>One-Click Layout Presets</span>
            </h3>

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { id: 'search_first', name: 'Search-First', desc: 'Finder Hero → Listings Grid' },
                { id: 'map_first', name: 'Map-Centric', desc: 'Embedded Map Top → Listings Below' },
                { id: 'university_first', name: 'University-Led', desc: 'Campus Hubs Top → Accommodations' },
                { id: 'curated_showcase', name: 'Curated 2-Col', desc: 'Spacious 2-column cards showcase' }
              ].map((preset) => {
                const isActive = config.preset === preset.id;
                return (
                  <button
                    type="button"
                    key={preset.id}
                    onClick={() => applyPreset(preset.id as any)}
                    className={`p-3 rounded-xl text-left border transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#F4EFE6] text-[#1A1C18] border-[#F4EFE6] shadow-xs font-semibold'
                        : 'bg-[#1A1C18] text-[#F4EFE6] border-[#F4EFE6]/15 hover:border-[#C9894B]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold">{preset.name}</span>
                      {isActive && <Check className="w-3.5 h-3.5 text-[#1A1C18]" />}
                    </div>
                    <p className={`text-[10px] leading-tight ${isActive ? 'text-[#1A1C18]/75' : 'text-[#B8B1A5]'}`}>
                      {preset.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section Reordering & Visibility */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs uppercase tracking-wider font-semibold text-[#F4EFE6] flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-[#C9894B]" />
                <span>Arrange Section Order</span>
              </h3>
              <button
                type="button"
                onClick={() => onChangeConfig(DEFAULT_LAYOUT_CONFIG)}
                className="text-[11px] text-[#C9894B] hover:underline flex items-center gap-1 cursor-pointer font-semibold"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset to Default</span>
              </button>
            </div>

            <div className="space-y-2">
              {config.sectionOrder.map((sectionId, index) => {
                const info = SECTION_LABELS[sectionId];
                if (!info) return null;
                const IconComponent = info.icon;
                const isHidden = config.hiddenSections[sectionId];

                return (
                  <div
                    key={sectionId}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                      isHidden
                        ? 'bg-[#1A1C18]/50 border-[#F4EFE6]/10 opacity-60'
                        : 'bg-[#1A1C18] border-[#F4EFE6]/12'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-5 h-5 rounded-full bg-[#2E322B] text-[#F4EFE6] text-[10px] font-mono flex items-center justify-center shrink-0">
                        {index + 1}
                      </span>
                      <IconComponent className="w-4 h-4 text-[#C9894B] shrink-0" />
                      <div className="min-w-0">
                        <p className={`text-xs font-semibold truncate ${isHidden ? 'line-through text-[#B8B1A5]' : 'text-[#F4EFE6]'}`}>
                          {info.title}
                        </p>
                        <p className="text-[10px] text-[#B8B1A5] truncate">{info.desc}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveSection(index, 'up')}
                        disabled={index === 0}
                        className="p-1 rounded text-[#B8B1A5] hover:text-[#F4EFE6] hover:bg-[#2E322B] disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => moveSection(index, 'down')}
                        disabled={index === config.sectionOrder.length - 1}
                        className="p-1 rounded text-[#B8B1A5] hover:text-[#F4EFE6] hover:bg-[#2E322B] disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleSectionVisibility(sectionId)}
                        className={`p-1 rounded hover:bg-[#2E322B] transition-colors cursor-pointer ${
                          isHidden ? 'text-[#B8B1A5]' : 'text-[#F4EFE6]'
                        }`}
                        title={isHidden ? 'Show Section' : 'Hide Section'}
                      >
                        {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Accommodation Grid Density */}
          <div>
            <h3 className="text-xs uppercase tracking-wider font-semibold text-[#F4EFE6] mb-2.5">
              Accommodation Card Grid Density
            </h3>
            <div className="flex items-center gap-2">
              {[
                { cols: 2 as const, label: 'Spacious (2 Cols)' },
                { cols: 3 as const, label: 'Balanced (3 Cols)' },
                { cols: 4 as const, label: 'Compact (4 Cols)' }
              ].map((item) => (
                <button
                  type="button"
                  key={item.cols}
                  onClick={() => onChangeConfig({ ...config, gridColumns: item.cols })}
                  className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-medium border text-center transition-colors cursor-pointer ${
                    config.gridColumns === item.cols
                      ? 'bg-[#F4EFE6] text-[#1A1C18] border-[#F4EFE6] font-semibold'
                      : 'bg-[#1A1C18] text-[#B8B1A5] border-[#F4EFE6]/15 hover:text-[#F4EFE6]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Direct User Intake & Feedback Input */}
          <div className="p-4 rounded-xl bg-[#1A1C18] border border-[#F4EFE6]/12 space-y-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#C9894B]" />
              <h3 className="text-xs font-bold text-[#F4EFE6]">
                Your Custom Layout Preferences
              </h3>
            </div>
            <p className="text-[11px] text-[#B8B1A5]">
              Save personal notes for your preferred browsing setup. Stored locally in your browser.
            </p>

            <textarea
              rows={3}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="e.g. 'Focus on Kiambu & JKUAT Juja bedsitters under KES 10,000...'"
              className="w-full p-2.5 text-xs bg-[#242722] border border-[#F4EFE6]/15 rounded-lg text-[#F4EFE6] placeholder-[#B8B1A5]/50 focus:outline-none focus:border-[#C9894B]"
            />

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={handleSaveNotes}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#F4EFE6] text-[#1A1C18] hover:bg-[#C9894B] font-semibold text-xs rounded-lg transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Save Notes</span>
              </button>

              {copiedNotification && (
                <span className="text-xs text-[#4ADE80] font-semibold flex items-center gap-1">
                  <Check className="w-3 h-3" /> Saved
                </span>
              )}
            </div>
          </div>

          {config.userIntakeNotes && (
            <div className="p-3 rounded-lg bg-[#2E322B] border border-[#F4EFE6]/12 text-xs">
              <span className="font-semibold text-[#F4EFE6]">Active Notes: </span>
              <span className="text-[#B8B1A5] italic">"{config.userIntakeNotes}"</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#F4EFE6]/12 bg-[#1A1C18] flex items-center justify-between">
          <span className="text-[11px] text-[#B8B1A5]">
            CampusStay Display Settings
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-[#F4EFE6] text-[#1A1C18] font-semibold text-xs rounded-lg hover:bg-[#C9894B] transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
