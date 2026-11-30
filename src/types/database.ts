// src/types/database.ts
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          email: string;
          storage_used: number;
          storage_quota: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string;
          email?: string;
          storage_used?: number;
          storage_quota?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          email?: string;
          storage_used?: number;
          storage_quota?: number;
          updated_at?: string;
        };
      };
      folders: {
        Row: {
          id: string;
          name: string;
          owner_id: string;
          parent_id: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          owner_id: string;
          parent_id?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          name?: string;
          parent_id?: string | null;
          updated_at?: string;
          deleted_at?: string | null;
        };
      };
      files: {
        Row: {
          id: string;
          name: string;
          mime_type: string;
          size: number;
          owner_id: string;
          folder_id: string | null;
          storage_path: string;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          mime_type: string;
          size: number;
          owner_id: string;
          folder_id?: string | null;
          storage_path: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          name?: string;
          folder_id?: string | null;
          updated_at?: string;
          deleted_at?: string | null;
        };
      };
      shares: {
        Row: {
          id: string;
          item_type: "file" | "folder";
          item_id: string;
          owner_id: string;
          shared_with: string;
          permission: "viewer" | "editor";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          item_type: "file" | "folder";
          item_id: string;
          owner_id: string;
          shared_with: string;
          permission: "viewer" | "editor";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          permission?: "viewer" | "editor";
          updated_at?: string;
        };
      };
      stars: {
        Row: {
          id: string;
          user_id: string;
          item_type: "file" | "folder";
          item_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          item_type: "file" | "folder";
          item_id: string;
          created_at?: string;
        };
        Update: never;
      };
      recent_files: {
        Row: {
          id: string;
          user_id: string;
          file_id: string;
          accessed_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          file_id: string;
          accessed_at?: string;
        };
        Update: {
          accessed_at?: string;
        };
      };
    };
    Functions: {
      calculate_storage_used: {
        Args: { p_user_id: string };
        Returns: number;
      };
      reserve_storage_quota: {
        Args: { p_user_id: string; p_file_size: number };
        Returns: boolean;
      };
      sync_storage_used: {
        Args: { p_user_id: string };
        Returns: void;
      };
      soft_delete_folder_cascade: {
        Args: { p_folder_id: string; p_user_id: string };
        Returns: void;
      };
      restore_folder_cascade: {
        Args: { p_folder_id: string; p_user_id: string };
        Returns: void;
      };
      permanently_delete_folder: {
        Args: { p_folder_id: string; p_user_id: string };
        Returns: { storage_path: string }[];
      };
      would_create_cycle: {
        Args: { p_folder_id: string; p_new_parent_id: string };
        Returns: boolean;
      };
      get_folder_ancestors: {
        Args: { p_folder_id: string };
        Returns: {
          id: string;
          name: string;
          parent_id: string | null;
          depth: number;
        }[];
      };
      check_file_permission: {
        Args: {
          p_user_id: string;
          p_file_id: string;
          p_min_permission: string;
        };
        Returns: boolean;
      };
    };
  };
}

// App types
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Folder = Database["public"]["Tables"]["folders"]["Row"];
export type FileRecord = Database["public"]["Tables"]["files"]["Row"];
export type Share = Database["public"]["Tables"]["shares"]["Row"];
export type Star = Database["public"]["Tables"]["stars"]["Row"];
export type RecentFile = Database["public"]["Tables"]["recent_files"]["Row"];

export type Permission = "viewer" | "editor" | "owner";
export type ItemType = "file" | "folder";

export interface FolderWithMeta extends Folder {
  isStarred?: boolean;
  permission?: Permission;
  sharedBy?: string;
}

export interface FileWithMeta extends FileRecord {
  isStarred?: boolean;
  permission?: Permission;
  sharedBy?: string;
  thumbnailUrl?: string;
}

export interface ShareWithDetails extends Share {
  sharedWithProfile?: {
    full_name: string;
    email: string;
  };
  ownerProfile?: {
    full_name: string;
    email: string;
  };
}
