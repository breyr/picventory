export interface UserItem {
    id: string;
    name: string;
    description: string;
    photoURL: string;
    tags: string[];
    uid: string;
    createdAt: Date | number;
    updatedAt: Date | number;
};

export type ThemePreference = 'system' | 'light' | 'dark';
export type ItemSortOrder = 'newest' | 'alphabetical';

export interface UserSettings {
    showDescriptionOnCards: boolean;
    showTagsOnCards: boolean;
    showTimestampsOnCards: boolean;
    theme: ThemePreference;
    itemSortOrder: ItemSortOrder;
}

export interface UserData {
    username: string;
    tags: string[];
    registrationComplete: boolean;
    settings?: Partial<UserSettings>;
};
