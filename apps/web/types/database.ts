export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      application_commands: {
        Row: {
          application_id: string
          description: string
          id: string
          name: string
          options: Json
        }
        Insert: {
          application_id: string
          description?: string
          id?: string
          name: string
          options?: Json
        }
        Update: {
          application_id?: string
          description?: string
          id?: string
          name?: string
          options?: Json
        }
        Relationships: [
          {
            foreignKeyName: "application_commands_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
        ]
      }
      applications: {
        Row: {
          bot_token_hash: string | null
          bot_user_id: string | null
          created_at: string
          description: string | null
          flags: number
          id: string
          name: string
          owner_id: string | null
        }
        Insert: {
          bot_token_hash?: string | null
          bot_user_id?: string | null
          created_at?: string
          description?: string | null
          flags?: number
          id?: string
          name: string
          owner_id?: string | null
        }
        Update: {
          bot_token_hash?: string | null
          bot_user_id?: string | null
          created_at?: string
          description?: string | null
          flags?: number
          id?: string
          name?: string
          owner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "applications_bot_user_id_fkey"
            columns: ["bot_user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log_entries: {
        Row: {
          action_type: number
          actor_id: string | null
          changes: Json
          created_at: string
          id: string
          options: Json
          reason: string | null
          server_id: string
          target_id: string | null
          target_type: string | null
        }
        Insert: {
          action_type: number
          actor_id?: string | null
          changes?: Json
          created_at?: string
          id?: string
          options?: Json
          reason?: string | null
          server_id: string
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action_type?: number
          actor_id?: string | null
          changes?: Json
          created_at?: string
          id?: string
          options?: Json
          reason?: string | null
          server_id?: string
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_entries_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_entries_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      automod_actions_log: {
        Row: {
          action: Json
          channel_id: string | null
          created_at: string
          id: string
          message_id: string | null
          rule_id: string | null
          server_id: string
          user_id: string | null
        }
        Insert: {
          action: Json
          channel_id?: string | null
          created_at?: string
          id?: string
          message_id?: string | null
          rule_id?: string | null
          server_id: string
          user_id?: string | null
        }
        Update: {
          action?: Json
          channel_id?: string | null
          created_at?: string
          id?: string
          message_id?: string | null
          rule_id?: string | null
          server_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "automod_actions_log_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automod_actions_log_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "automod_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automod_actions_log_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automod_actions_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      automod_rules: {
        Row: {
          actions: Json
          created_at: string
          enabled: boolean
          event_type: Database["public"]["Enums"]["automod_event_type"]
          exempt_channels: string[]
          exempt_roles: string[]
          id: string
          name: string
          position: number
          server_id: string
          trigger_metadata: Json
          trigger_type: number
        }
        Insert: {
          actions?: Json
          created_at?: string
          enabled?: boolean
          event_type?: Database["public"]["Enums"]["automod_event_type"]
          exempt_channels?: string[]
          exempt_roles?: string[]
          id?: string
          name: string
          position?: number
          server_id: string
          trigger_metadata?: Json
          trigger_type?: number
        }
        Update: {
          actions?: Json
          created_at?: string
          enabled?: boolean
          event_type?: Database["public"]["Enums"]["automod_event_type"]
          exempt_channels?: string[]
          exempt_roles?: string[]
          id?: string
          name?: string
          position?: number
          server_id?: string
          trigger_metadata?: Json
          trigger_type?: number
        }
        Relationships: [
          {
            foreignKeyName: "automod_rules_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      channel_permission_overwrites: {
        Row: {
          allow: number
          channel_id: string
          deny: number
          id: string
          target_id: string
          target_type: Database["public"]["Enums"]["overwrite_target_type"]
        }
        Insert: {
          allow?: number
          channel_id: string
          deny?: number
          id?: string
          target_id: string
          target_type: Database["public"]["Enums"]["overwrite_target_type"]
        }
        Update: {
          allow?: number
          channel_id?: string
          deny?: number
          id?: string
          target_id?: string
          target_type?: Database["public"]["Enums"]["overwrite_target_type"]
        }
        Relationships: [
          {
            foreignKeyName: "channel_permission_overwrites_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
        ]
      }
      channel_read_states: {
        Row: {
          channel_id: string
          last_read_at: string
          last_read_message_id: string | null
          mention_count: number
          user_id: string
        }
        Insert: {
          channel_id: string
          last_read_at?: string
          last_read_message_id?: string | null
          mention_count?: number
          user_id: string
        }
        Update: {
          channel_id?: string
          last_read_at?: string
          last_read_message_id?: string | null
          mention_count?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "channel_read_states_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channel_read_states_last_read_message_id_fkey"
            columns: ["last_read_message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channel_read_states_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      channels: {
        Row: {
          available_tags: Json
          bitrate: number | null
          created_at: string
          default_auto_archive_duration: number | null
          default_forum_layout: number | null
          default_reaction_emoji: string | null
          default_sort_order: number | null
          deleted_at: string | null
          flags: number
          id: string
          last_message_id: string | null
          last_pin_timestamp: string | null
          name: string | null
          nsfw: boolean
          parent_id: string | null
          position: number
          rate_limit_per_user: number
          rtc_region: string | null
          server_id: string | null
          topic: string | null
          type: Database["public"]["Enums"]["channel_type"]
          updated_at: string
          user_limit: number | null
          video_quality_mode: number | null
        }
        Insert: {
          available_tags?: Json
          bitrate?: number | null
          created_at?: string
          default_auto_archive_duration?: number | null
          default_forum_layout?: number | null
          default_reaction_emoji?: string | null
          default_sort_order?: number | null
          deleted_at?: string | null
          flags?: number
          id?: string
          last_message_id?: string | null
          last_pin_timestamp?: string | null
          name?: string | null
          nsfw?: boolean
          parent_id?: string | null
          position?: number
          rate_limit_per_user?: number
          rtc_region?: string | null
          server_id?: string | null
          topic?: string | null
          type: Database["public"]["Enums"]["channel_type"]
          updated_at?: string
          user_limit?: number | null
          video_quality_mode?: number | null
        }
        Update: {
          available_tags?: Json
          bitrate?: number | null
          created_at?: string
          default_auto_archive_duration?: number | null
          default_forum_layout?: number | null
          default_reaction_emoji?: string | null
          default_sort_order?: number | null
          deleted_at?: string | null
          flags?: number
          id?: string
          last_message_id?: string | null
          last_pin_timestamp?: string | null
          name?: string | null
          nsfw?: boolean
          parent_id?: string | null
          position?: number
          rate_limit_per_user?: number
          rtc_region?: string | null
          server_id?: string | null
          topic?: string | null
          type?: Database["public"]["Enums"]["channel_type"]
          updated_at?: string
          user_limit?: number | null
          video_quality_mode?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "channels_last_message_id_fkey"
            columns: ["last_message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channels_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channels_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      content_reports: {
        Row: {
          channel_id: string | null
          created_at: string
          id: string
          message_id: string | null
          reason: string
          reported_user_id: string | null
          reporter_id: string | null
          resolved_at: string | null
          resolver_id: string | null
          server_id: string | null
          status: Database["public"]["Enums"]["report_status"]
        }
        Insert: {
          channel_id?: string | null
          created_at?: string
          id?: string
          message_id?: string | null
          reason: string
          reported_user_id?: string | null
          reporter_id?: string | null
          resolved_at?: string | null
          resolver_id?: string | null
          server_id?: string | null
          status?: Database["public"]["Enums"]["report_status"]
        }
        Update: {
          channel_id?: string | null
          created_at?: string
          id?: string
          message_id?: string | null
          reason?: string
          reported_user_id?: string | null
          reporter_id?: string | null
          resolved_at?: string | null
          resolver_id?: string | null
          server_id?: string | null
          status?: Database["public"]["Enums"]["report_status"]
        }
        Relationships: [
          {
            foreignKeyName: "content_reports_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_reported_user_id_fkey"
            columns: ["reported_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_resolver_id_fkey"
            columns: ["resolver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_emojis: {
        Row: {
          animated: boolean
          available: boolean
          created_at: string
          created_by: string | null
          id: string
          media_path: string
          name: string
          server_id: string
        }
        Insert: {
          animated?: boolean
          available?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          media_path: string
          name: string
          server_id: string
        }
        Update: {
          animated?: boolean
          available?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          media_path?: string
          name?: string
          server_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "custom_emojis_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custom_emojis_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      discovery_categories: {
        Row: {
          id: string
          name: string
          position: number
          slug: string
        }
        Insert: {
          id?: string
          name: string
          position?: number
          slug: string
        }
        Update: {
          id?: string
          name?: string
          position?: number
          slug?: string
        }
        Relationships: []
      }
      dm_channel_pairs: {
        Row: {
          dm_channel_id: string
          user_a: string
          user_b: string
        }
        Insert: {
          dm_channel_id: string
          user_a: string
          user_b: string
        }
        Update: {
          dm_channel_id?: string
          user_a?: string
          user_b?: string
        }
        Relationships: [
          {
            foreignKeyName: "dm_channel_pairs_dm_channel_id_fkey"
            columns: ["dm_channel_id"]
            isOneToOne: true
            referencedRelation: "dm_channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dm_channel_pairs_user_a_fkey"
            columns: ["user_a"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dm_channel_pairs_user_b_fkey"
            columns: ["user_b"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dm_channels: {
        Row: {
          created_at: string
          icon_path: string | null
          id: string
          is_group: boolean
          last_message_id: string | null
          name: string | null
          owner_id: string | null
        }
        Insert: {
          created_at?: string
          icon_path?: string | null
          id?: string
          is_group?: boolean
          last_message_id?: string | null
          name?: string | null
          owner_id?: string | null
        }
        Update: {
          created_at?: string
          icon_path?: string | null
          id?: string
          is_group?: boolean
          last_message_id?: string | null
          name?: string | null
          owner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dm_channels_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dm_messages: {
        Row: {
          author_id: string
          content: string | null
          created_at: string
          deleted_at: string | null
          dm_channel_id: string
          edited_at: string | null
          flags: number
          id: string
          reply_to_id: string | null
          type: Database["public"]["Enums"]["message_type"]
        }
        Insert: {
          author_id: string
          content?: string | null
          created_at?: string
          deleted_at?: string | null
          dm_channel_id: string
          edited_at?: string | null
          flags?: number
          id?: string
          reply_to_id?: string | null
          type?: Database["public"]["Enums"]["message_type"]
        }
        Update: {
          author_id?: string
          content?: string | null
          created_at?: string
          deleted_at?: string | null
          dm_channel_id?: string
          edited_at?: string | null
          flags?: number
          id?: string
          reply_to_id?: string | null
          type?: Database["public"]["Enums"]["message_type"]
        }
        Relationships: [
          {
            foreignKeyName: "dm_messages_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dm_messages_dm_channel_id_fkey"
            columns: ["dm_channel_id"]
            isOneToOne: false
            referencedRelation: "dm_channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dm_messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "dm_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      dm_participants: {
        Row: {
          dm_channel_id: string
          hidden: boolean
          joined_at: string
          nick: string | null
          user_id: string
        }
        Insert: {
          dm_channel_id: string
          hidden?: boolean
          joined_at?: string
          nick?: string | null
          user_id: string
        }
        Update: {
          dm_channel_id?: string
          hidden?: boolean
          joined_at?: string
          nick?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dm_participants_dm_channel_id_fkey"
            columns: ["dm_channel_id"]
            isOneToOne: false
            referencedRelation: "dm_channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dm_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dm_read_states: {
        Row: {
          dm_channel_id: string
          last_read_at: string
          last_read_message_id: string | null
          user_id: string
        }
        Insert: {
          dm_channel_id: string
          last_read_at?: string
          last_read_message_id?: string | null
          user_id: string
        }
        Update: {
          dm_channel_id?: string
          last_read_at?: string
          last_read_message_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dm_read_states_dm_channel_id_fkey"
            columns: ["dm_channel_id"]
            isOneToOne: false
            referencedRelation: "dm_channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dm_read_states_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      entitlements: {
        Row: {
          created_at: string
          ends_at: string | null
          id: string
          sku: string
          starts_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          ends_at?: string | null
          id?: string
          sku: string
          starts_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          ends_at?: string | null
          id?: string
          sku?: string
          starts_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "entitlements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_tags: {
        Row: {
          channel_id: string
          emoji: string | null
          id: string
          moderated: boolean
          name: string
        }
        Insert: {
          channel_id: string
          emoji?: string | null
          id?: string
          moderated?: boolean
          name: string
        }
        Update: {
          channel_id?: string
          emoji?: string | null
          id?: string
          moderated?: boolean
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "forum_tags_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
        ]
      }
      friendships: {
        Row: {
          created_at: string
          id: string
          requested_by: string
          status: Database["public"]["Enums"]["friendship_status"]
          updated_at: string
          user_a: string
          user_b: string
        }
        Insert: {
          created_at?: string
          id?: string
          requested_by: string
          status: Database["public"]["Enums"]["friendship_status"]
          updated_at?: string
          user_a: string
          user_b: string
        }
        Update: {
          created_at?: string
          id?: string
          requested_by?: string
          status?: Database["public"]["Enums"]["friendship_status"]
          updated_at?: string
          user_a?: string
          user_b?: string
        }
        Relationships: [
          {
            foreignKeyName: "friendships_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friendships_user_a_fkey"
            columns: ["user_a"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friendships_user_b_fkey"
            columns: ["user_b"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invite_uses: {
        Row: {
          id: string
          invite_id: string
          joined_at: string
          user_id: string | null
        }
        Insert: {
          id?: string
          invite_id: string
          joined_at?: string
          user_id?: string | null
        }
        Update: {
          id?: string
          invite_id?: string
          joined_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invite_uses_invite_id_fkey"
            columns: ["invite_id"]
            isOneToOne: false
            referencedRelation: "invites"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invite_uses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invites: {
        Row: {
          channel_id: string | null
          code: string
          created_at: string
          expires_at: string | null
          id: string
          inviter_id: string | null
          max_age: number
          max_uses: number
          server_id: string
          target_type: Database["public"]["Enums"]["invite_target_type"]
          target_user_id: string | null
          temporary: boolean
          uses: number
        }
        Insert: {
          channel_id?: string | null
          code: string
          created_at?: string
          expires_at?: string | null
          id?: string
          inviter_id?: string | null
          max_age?: number
          max_uses?: number
          server_id: string
          target_type?: Database["public"]["Enums"]["invite_target_type"]
          target_user_id?: string | null
          temporary?: boolean
          uses?: number
        }
        Update: {
          channel_id?: string | null
          code?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          inviter_id?: string | null
          max_age?: number
          max_uses?: number
          server_id?: string
          target_type?: Database["public"]["Enums"]["invite_target_type"]
          target_user_id?: string | null
          temporary?: boolean
          uses?: number
        }
        Relationships: [
          {
            foreignKeyName: "invites_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invites_inviter_id_fkey"
            columns: ["inviter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invites_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invites_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      media_objects: {
        Row: {
          bucket: string
          content_type: string
          created_at: string
          id: string
          owner_id: string | null
          path: string
          purpose: string
          sha256: string | null
          size_bytes: number
          status: string
        }
        Insert: {
          bucket: string
          content_type: string
          created_at?: string
          id?: string
          owner_id?: string | null
          path: string
          purpose: string
          sha256?: string | null
          size_bytes: number
          status?: string
        }
        Update: {
          bucket?: string
          content_type?: string
          created_at?: string
          id?: string
          owner_id?: string | null
          path?: string
          purpose?: string
          sha256?: string | null
          size_bytes?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "media_objects_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      message_attachments: {
        Row: {
          content_type: string
          created_at: string
          duration_secs: number | null
          ephemeral: boolean
          filename: string
          height: number | null
          id: string
          media_object_id: string
          message_id: string
          size_bytes: number
          waveform: string | null
          width: number | null
        }
        Insert: {
          content_type: string
          created_at?: string
          duration_secs?: number | null
          ephemeral?: boolean
          filename: string
          height?: number | null
          id?: string
          media_object_id: string
          message_id: string
          size_bytes: number
          waveform?: string | null
          width?: number | null
        }
        Update: {
          content_type?: string
          created_at?: string
          duration_secs?: number | null
          ephemeral?: boolean
          filename?: string
          height?: number | null
          id?: string
          media_object_id?: string
          message_id?: string
          size_bytes?: number
          waveform?: string | null
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "message_attachments_media_object_id_fkey"
            columns: ["media_object_id"]
            isOneToOne: false
            referencedRelation: "media_objects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_attachments_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      message_reactions: {
        Row: {
          burst: boolean
          created_at: string
          emoji_animated: boolean
          emoji_name: string
          message_id: string
          user_id: string
        }
        Insert: {
          burst?: boolean
          created_at?: string
          emoji_animated?: boolean
          emoji_name: string
          message_id: string
          user_id: string
        }
        Update: {
          burst?: boolean
          created_at?: string
          emoji_animated?: boolean
          emoji_name?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      message_stickers: {
        Row: {
          message_id: string
          sticker_id: string
        }
        Insert: {
          message_id: string
          sticker_id: string
        }
        Update: {
          message_id?: string
          sticker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_stickers_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_stickers_sticker_id_fkey"
            columns: ["sticker_id"]
            isOneToOne: false
            referencedRelation: "stickers"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          author_id: string | null
          channel_id: string
          content: string
          created_at: string
          deleted_at: string | null
          edited_at: string | null
          flags: number
          id: string
          mention_everyone: boolean
          pinned: boolean
          pinned_at: string | null
          pinned_by: string | null
          reply_to_id: string | null
          search_vector: unknown
          thread_id: string | null
          tts: boolean
          type: Database["public"]["Enums"]["message_type"]
          webhook_id: string | null
        }
        Insert: {
          author_id?: string | null
          channel_id: string
          content?: string
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          flags?: number
          id?: string
          mention_everyone?: boolean
          pinned?: boolean
          pinned_at?: string | null
          pinned_by?: string | null
          reply_to_id?: string | null
          search_vector?: unknown
          thread_id?: string | null
          tts?: boolean
          type?: Database["public"]["Enums"]["message_type"]
          webhook_id?: string | null
        }
        Update: {
          author_id?: string | null
          channel_id?: string
          content?: string
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          flags?: number
          id?: string
          mention_everyone?: boolean
          pinned?: boolean
          pinned_at?: string | null
          pinned_by?: string | null
          reply_to_id?: string | null
          search_vector?: unknown
          thread_id?: string | null
          tts?: boolean
          type?: Database["public"]["Enums"]["message_type"]
          webhook_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_pinned_by_fkey"
            columns: ["pinned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_webhook_id_fkey"
            columns: ["webhook_id"]
            isOneToOne: false
            referencedRelation: "webhooks"
            referencedColumns: ["id"]
          },
        ]
      }
      moderation_cases: {
        Row: {
          action: Database["public"]["Enums"]["moderation_action"]
          created_at: string
          duration_seconds: number | null
          expires_at: string | null
          id: string
          metadata: Json
          moderator_id: string | null
          reason: string | null
          server_id: string
          target_user_id: string
        }
        Insert: {
          action: Database["public"]["Enums"]["moderation_action"]
          created_at?: string
          duration_seconds?: number | null
          expires_at?: string | null
          id?: string
          metadata?: Json
          moderator_id?: string | null
          reason?: string | null
          server_id: string
          target_user_id: string
        }
        Update: {
          action?: Database["public"]["Enums"]["moderation_action"]
          created_at?: string
          duration_seconds?: number | null
          expires_at?: string | null
          id?: string
          metadata?: Json
          moderator_id?: string | null
          reason?: string | null
          server_id?: string
          target_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "moderation_cases_moderator_id_fkey"
            columns: ["moderator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_cases_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_cases_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_inbox_items: {
        Row: {
          body: string | null
          category: string
          created_at: string
          id: string
          read_at: string | null
          reference: Json
          title: string
          user_id: string
        }
        Insert: {
          body?: string | null
          category: string
          created_at?: string
          id?: string
          read_at?: string | null
          reference?: Json
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          category?: string
          created_at?: string
          id?: string
          read_at?: string | null
          reference?: Json
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_inbox_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      presence_snapshots: {
        Row: {
          activities: Json
          client_status: Json
          custom_status: string | null
          last_seen_at: string
          status: Database["public"]["Enums"]["user_status"]
          user_id: string
        }
        Insert: {
          activities?: Json
          client_status?: Json
          custom_status?: string | null
          last_seen_at?: string
          status: Database["public"]["Enums"]["user_status"]
          user_id: string
        }
        Update: {
          activities?: Json
          client_status?: Json
          custom_status?: string | null
          last_seen_at?: string
          status?: Database["public"]["Enums"]["user_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "presence_snapshots_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_widgets: {
        Row: {
          created_at: string
          id: string
          image_path: string | null
          payload: Json
          position: number
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          image_path?: string | null
          payload?: Json
          position?: number
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          image_path?: string | null
          payload?: Json
          position?: number
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_widgets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          accent_color: string | null
          avatar_decoration: string | null
          avatar_path: string | null
          banner_color: string | null
          banner_path: string | null
          bio: string | null
          created_at: string
          custom_status: string | null
          custom_status_emoji: string | null
          custom_status_expires_at: string | null
          deleted_at: string | null
          discriminator: string | null
          display_name: string
          display_name_font: string | null
          email_notifications: boolean
          flags: number
          id: string
          locale: string
          mfa_enabled_cache: boolean
          nameplate: string | null
          phone: string | null
          premium_since: string | null
          premium_type: number
          profile_effect: string | null
          profile_frame: string | null
          pronouns: string | null
          status: Database["public"]["Enums"]["user_status"]
          updated_at: string
          username: string
        }
        Insert: {
          accent_color?: string | null
          avatar_decoration?: string | null
          avatar_path?: string | null
          banner_color?: string | null
          banner_path?: string | null
          bio?: string | null
          created_at?: string
          custom_status?: string | null
          custom_status_emoji?: string | null
          custom_status_expires_at?: string | null
          deleted_at?: string | null
          discriminator?: string | null
          display_name: string
          display_name_font?: string | null
          email_notifications?: boolean
          flags?: number
          id: string
          locale?: string
          mfa_enabled_cache?: boolean
          nameplate?: string | null
          phone?: string | null
          premium_since?: string | null
          premium_type?: number
          profile_effect?: string | null
          profile_frame?: string | null
          pronouns?: string | null
          status?: Database["public"]["Enums"]["user_status"]
          updated_at?: string
          username: string
        }
        Update: {
          accent_color?: string | null
          avatar_decoration?: string | null
          avatar_path?: string | null
          banner_color?: string | null
          banner_path?: string | null
          bio?: string | null
          created_at?: string
          custom_status?: string | null
          custom_status_emoji?: string | null
          custom_status_expires_at?: string | null
          deleted_at?: string | null
          discriminator?: string | null
          display_name?: string
          display_name_font?: string | null
          email_notifications?: boolean
          flags?: number
          id?: string
          locale?: string
          mfa_enabled_cache?: boolean
          nameplate?: string | null
          phone?: string | null
          premium_since?: string | null
          premium_type?: number
          profile_effect?: string | null
          profile_frame?: string | null
          pronouns?: string | null
          status?: Database["public"]["Enums"]["user_status"]
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      profile_connections: {
        Row: {
          created_at: string
          id: string
          position: number
          provider: string
          updated_at: string
          url: string | null
          user_id: string
          username: string
          verified: boolean
          visibility: string
        }
        Insert: {
          created_at?: string
          id?: string
          position?: number
          provider: string
          updated_at?: string
          url?: string | null
          user_id: string
          username: string
          verified?: boolean
          visibility?: string
        }
        Update: {
          created_at?: string
          id?: string
          position?: number
          provider?: string
          updated_at?: string
          url?: string | null
          user_id?: string
          username?: string
          verified?: boolean
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_connections_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      server_bans: {
        Row: {
          banned_by: string | null
          created_at: string
          reason: string | null
          server_id: string
          user_id: string
        }
        Insert: {
          banned_by?: string | null
          created_at?: string
          reason?: string | null
          server_id: string
          user_id: string
        }
        Update: {
          banned_by?: string | null
          created_at?: string
          reason?: string | null
          server_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "server_bans_banned_by_fkey"
            columns: ["banned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "server_bans_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "server_bans_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      server_discovery_categories: {
        Row: {
          category_id: string
          server_id: string
        }
        Insert: {
          category_id: string
          server_id: string
        }
        Update: {
          category_id?: string
          server_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "server_discovery_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "discovery_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "server_discovery_categories_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      server_integrations: {
        Row: {
          application_id: string
          created_at: string
          enabled: boolean
          id: string
          server_id: string
        }
        Insert: {
          application_id: string
          created_at?: string
          enabled?: boolean
          id?: string
          server_id: string
        }
        Update: {
          application_id?: string
          created_at?: string
          enabled?: boolean
          id?: string
          server_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "server_integrations_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "server_integrations_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      server_member_roles: {
        Row: {
          role_id: string
          server_id: string
          user_id: string
        }
        Insert: {
          role_id: string
          server_id: string
          user_id: string
        }
        Update: {
          role_id?: string
          server_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "server_member_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "server_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "server_member_roles_server_id_user_id_fkey"
            columns: ["server_id", "user_id"]
            isOneToOne: false
            referencedRelation: "server_members"
            referencedColumns: ["server_id", "user_id"]
          },
        ]
      }
      server_members: {
        Row: {
          accent_color: string | null
          avatar_path: string | null
          banner_path: string | null
          bio: string | null
          communication_disabled_until: string | null
          deaf: boolean
          flags: number
          joined_at: string
          mute: boolean
          nickname: string | null
          pending: boolean
          premium_since: string | null
          server_id: string
          user_id: string
        }
        Insert: {
          accent_color?: string | null
          avatar_path?: string | null
          banner_path?: string | null
          bio?: string | null
          communication_disabled_until?: string | null
          deaf?: boolean
          flags?: number
          joined_at?: string
          mute?: boolean
          nickname?: string | null
          pending?: boolean
          premium_since?: string | null
          server_id: string
          user_id: string
        }
        Update: {
          accent_color?: string | null
          avatar_path?: string | null
          banner_path?: string | null
          bio?: string | null
          communication_disabled_until?: string | null
          deaf?: boolean
          flags?: number
          joined_at?: string
          mute?: boolean
          nickname?: string | null
          pending?: boolean
          premium_since?: string | null
          server_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "server_members_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "server_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      server_roles: {
        Row: {
          color: number
          created_at: string
          hoist: boolean
          icon_path: string | null
          id: string
          is_everyone: boolean
          managed: boolean
          mentionable: boolean
          name: string
          permissions: number
          position: number
          server_id: string
          unicode_emoji: string | null
        }
        Insert: {
          color?: number
          created_at?: string
          hoist?: boolean
          icon_path?: string | null
          id?: string
          is_everyone?: boolean
          managed?: boolean
          mentionable?: boolean
          name: string
          permissions?: number
          position?: number
          server_id: string
          unicode_emoji?: string | null
        }
        Update: {
          color?: number
          created_at?: string
          hoist?: boolean
          icon_path?: string | null
          id?: string
          is_everyone?: boolean
          managed?: boolean
          mentionable?: boolean
          name?: string
          permissions?: number
          position?: number
          server_id?: string
          unicode_emoji?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "server_roles_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      servers: {
        Row: {
          afk_channel_id: string | null
          afk_timeout: number
          approximate_member_count: number
          approximate_presence_count: number
          banner_path: string | null
          created_at: string
          default_message_notifications: number
          deleted_at: string | null
          description: string | null
          discovery_enabled: boolean
          discovery_splash_path: string | null
          explicit_content_filter: number
          features: string[]
          icon_path: string | null
          id: string
          is_discoverable: boolean
          max_members: number | null
          max_presences: number | null
          mfa_level: number
          name: string
          nsfw_level: number
          owner_id: string
          preferred_locale: string
          premium_subscription_count: number
          premium_tier: number
          public_updates_channel_id: string | null
          rules_channel_id: string | null
          safety_alerts_channel_id: string | null
          splash_path: string | null
          system_channel_flags: number
          system_channel_id: string | null
          updated_at: string
          vanity_code: string | null
          verification_level: number
          widget_channel_id: string | null
          widget_enabled: boolean
        }
        Insert: {
          afk_channel_id?: string | null
          afk_timeout?: number
          approximate_member_count?: number
          approximate_presence_count?: number
          banner_path?: string | null
          created_at?: string
          default_message_notifications?: number
          deleted_at?: string | null
          description?: string | null
          discovery_enabled?: boolean
          discovery_splash_path?: string | null
          explicit_content_filter?: number
          features?: string[]
          icon_path?: string | null
          id?: string
          is_discoverable?: boolean
          max_members?: number | null
          max_presences?: number | null
          mfa_level?: number
          name: string
          nsfw_level?: number
          owner_id: string
          preferred_locale?: string
          premium_subscription_count?: number
          premium_tier?: number
          public_updates_channel_id?: string | null
          rules_channel_id?: string | null
          safety_alerts_channel_id?: string | null
          splash_path?: string | null
          system_channel_flags?: number
          system_channel_id?: string | null
          updated_at?: string
          vanity_code?: string | null
          verification_level?: number
          widget_channel_id?: string | null
          widget_enabled?: boolean
        }
        Update: {
          afk_channel_id?: string | null
          afk_timeout?: number
          approximate_member_count?: number
          approximate_presence_count?: number
          banner_path?: string | null
          created_at?: string
          default_message_notifications?: number
          deleted_at?: string | null
          description?: string | null
          discovery_enabled?: boolean
          discovery_splash_path?: string | null
          explicit_content_filter?: number
          features?: string[]
          icon_path?: string | null
          id?: string
          is_discoverable?: boolean
          max_members?: number | null
          max_presences?: number | null
          mfa_level?: number
          name?: string
          nsfw_level?: number
          owner_id?: string
          preferred_locale?: string
          premium_subscription_count?: number
          premium_tier?: number
          public_updates_channel_id?: string | null
          rules_channel_id?: string | null
          safety_alerts_channel_id?: string | null
          splash_path?: string | null
          system_channel_flags?: number
          system_channel_id?: string | null
          updated_at?: string
          vanity_code?: string | null
          verification_level?: number
          widget_channel_id?: string | null
          widget_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "servers_afk_channel_id_fkey"
            columns: ["afk_channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "servers_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "servers_public_updates_channel_id_fkey"
            columns: ["public_updates_channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "servers_rules_channel_id_fkey"
            columns: ["rules_channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "servers_safety_alerts_channel_id_fkey"
            columns: ["safety_alerts_channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "servers_system_channel_id_fkey"
            columns: ["system_channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "servers_widget_channel_id_fkey"
            columns: ["widget_channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
        ]
      }
      soundboard_sounds: {
        Row: {
          created_at: string
          emoji: string | null
          id: string
          media_path: string
          name: string
          server_id: string
          volume: number
        }
        Insert: {
          created_at?: string
          emoji?: string | null
          id?: string
          media_path: string
          name: string
          server_id: string
          volume?: number
        }
        Update: {
          created_at?: string
          emoji?: string | null
          id?: string
          media_path?: string
          name?: string
          server_id?: string
          volume?: number
        }
        Relationships: [
          {
            foreignKeyName: "soundboard_sounds_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      stage_instances: {
        Row: {
          channel_id: string
          created_at: string
          id: string
          privacy_level: number
          server_id: string
          topic: string
        }
        Insert: {
          channel_id: string
          created_at?: string
          id?: string
          privacy_level?: number
          server_id: string
          topic: string
        }
        Update: {
          channel_id?: string
          created_at?: string
          id?: string
          privacy_level?: number
          server_id?: string
          topic?: string
        }
        Relationships: [
          {
            foreignKeyName: "stage_instances_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: true
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stage_instances_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      stickers: {
        Row: {
          created_at: string
          description: string | null
          format_type: number
          id: string
          media_path: string
          name: string
          server_id: string | null
          tags: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          format_type?: number
          id?: string
          media_path: string
          name: string
          server_id?: string | null
          tags?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          format_type?: number
          id?: string
          media_path?: string
          name?: string
          server_id?: string | null
          tags?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stickers_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      thread_members: {
        Row: {
          flags: number
          join_timestamp: string
          muted: boolean
          thread_id: string
          user_id: string
        }
        Insert: {
          flags?: number
          join_timestamp?: string
          muted?: boolean
          thread_id: string
          user_id: string
        }
        Update: {
          flags?: number
          join_timestamp?: string
          muted?: boolean
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "thread_members_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "thread_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      thread_metadata: {
        Row: {
          archive_timestamp: string | null
          archived: boolean
          auto_archive_duration: number
          channel_id: string
          create_timestamp: string
          invitable: boolean
          locked: boolean
        }
        Insert: {
          archive_timestamp?: string | null
          archived?: boolean
          auto_archive_duration?: number
          channel_id: string
          create_timestamp?: string
          invitable?: boolean
          locked?: boolean
        }
        Update: {
          archive_timestamp?: string | null
          archived?: boolean
          auto_archive_duration?: number
          channel_id?: string
          create_timestamp?: string
          invitable?: boolean
          locked?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "thread_metadata_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: true
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
        ]
      }
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          reason: string | null
        }
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
          reason?: string | null
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_notes: {
        Row: {
          author_id: string
          note: string
          target_id: string
          updated_at: string
        }
        Insert: {
          author_id: string
          note?: string
          target_id: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          note?: string
          target_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_notes_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_notes_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_settings: {
        Row: {
          accessibility: Json
          advanced: Json
          appearance: Json
          keybinds: Json
          locale: string
          message_display: string
          notifications: Json
          privacy: Json
          streamer_mode: Json
          text_and_images: Json
          theme: string
          theme_colors: Json
          timezone: string | null
          ui_density: string
          updated_at: string
          user_id: string
          voice_and_video: Json
        }
        Insert: {
          accessibility?: Json
          advanced?: Json
          appearance?: Json
          keybinds?: Json
          locale?: string
          message_display?: string
          notifications?: Json
          privacy?: Json
          streamer_mode?: Json
          text_and_images?: Json
          theme?: string
          theme_colors?: Json
          timezone?: string | null
          ui_density?: string
          updated_at?: string
          user_id: string
          voice_and_video?: Json
        }
        Update: {
          accessibility?: Json
          advanced?: Json
          appearance?: Json
          keybinds?: Json
          locale?: string
          message_display?: string
          notifications?: Json
          privacy?: Json
          streamer_mode?: Json
          text_and_images?: Json
          theme?: string
          theme_colors?: Json
          timezone?: string | null
          ui_density?: string
          updated_at?: string
          user_id?: string
          voice_and_video?: Json
        }
        Relationships: [
          {
            foreignKeyName: "user_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      voice_states: {
        Row: {
          channel_id: string
          deaf: boolean
          mute: boolean
          request_to_speak_timestamp: string | null
          self_deaf: boolean
          self_mute: boolean
          self_stream: boolean
          self_video: boolean
          server_id: string
          session_id: string
          suppress: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          channel_id: string
          deaf?: boolean
          mute?: boolean
          request_to_speak_timestamp?: string | null
          self_deaf?: boolean
          self_mute?: boolean
          self_stream?: boolean
          self_video?: boolean
          server_id: string
          session_id: string
          suppress?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          channel_id?: string
          deaf?: boolean
          mute?: boolean
          request_to_speak_timestamp?: string | null
          self_deaf?: boolean
          self_mute?: boolean
          self_stream?: boolean
          self_video?: boolean
          server_id?: string
          session_id?: string
          suppress?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voice_states_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voice_states_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voice_states_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      webhooks: {
        Row: {
          avatar_path: string | null
          channel_id: string
          created_at: string
          id: string
          name: string
          server_id: string | null
          token_hash: string
          token_hint: string | null
          type: Database["public"]["Enums"]["webhook_type"]
        }
        Insert: {
          avatar_path?: string | null
          channel_id: string
          created_at?: string
          id?: string
          name: string
          server_id?: string | null
          token_hash: string
          token_hint?: string | null
          type?: Database["public"]["Enums"]["webhook_type"]
        }
        Update: {
          avatar_path?: string | null
          channel_id?: string
          created_at?: string
          id?: string
          name?: string
          server_id?: string | null
          token_hash?: string
          token_hint?: string | null
          type?: Database["public"]["Enums"]["webhook_type"]
        }
        Relationships: [
          {
            foreignKeyName: "webhooks_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "webhooks_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      append_audit_log: {
        Args: {
          p_action_type: number
          p_changes?: Json
          p_options?: Json
          p_reason?: string
          p_server_id: string
          p_target_id?: string
          p_target_type?: string
        }
        Returns: string
      }
      can_view_message: {
        Args: { p_message_id: string; p_user_id?: string }
        Returns: boolean
      }
      channel_permissions: {
        Args: { p_channel_id: string; p_user_id?: string }
        Returns: number
      }
      create_dm: { Args: { p_recipient_id: string }; Returns: string }
      create_group_dm: { Args: { p_recipient_ids: string[] }; Returns: string }
      create_server: {
        Args: { p_icon_path?: string; p_name: string }
        Returns: Json
      }
      friends_with: { Args: { p_a: string; p_b: string }; Returns: boolean }
      get_invite_preview: { Args: { p_code: string }; Returns: Json }
      has_perm: {
        Args: { p_bit: number; p_channel_id: string; p_user_id?: string }
        Returns: boolean
      }
      has_server_perm: {
        Args: { p_bit: number; p_server_id: string; p_user_id?: string }
        Returns: boolean
      }
      is_blocked_either: {
        Args: { p_a: string; p_b: string }
        Returns: boolean
      }
      is_dm_participant: {
        Args: { p_dm_channel_id: string; p_user_id?: string }
        Returns: boolean
      }
      is_member_timed_out: {
        Args: { p_server_id: string; p_user_id?: string }
        Returns: boolean
      }
      is_server_member: {
        Args: { p_server_id: string; p_user_id?: string }
        Returns: boolean
      }
      join_discoverable_server: {
        Args: { p_server_id: string }
        Returns: Json
      }
      redeem_invite: { Args: { p_code: string }; Returns: Json }
      soft_delete_dm_message: {
        Args: { p_message_id: string }
        Returns: boolean
      }
      soft_delete_message: { Args: { p_message_id: string }; Returns: boolean }
      transfer_ownership: {
        Args: { p_new_owner: string; p_server_id: string }
        Returns: undefined
      }
    }
    Enums: {
      automod_event_type: "message_send"
      channel_type:
        | "guild_text"
        | "guild_voice"
        | "guild_category"
        | "guild_announcement"
        | "guild_stage"
        | "guild_forum"
        | "dm"
        | "group_dm"
        | "public_thread"
        | "private_thread"
        | "news_thread"
      friendship_status: "pending" | "accepted"
      invite_target_type: "stream" | "embedded_application" | "none"
      message_type:
        | "default"
        | "recipient_add"
        | "recipient_remove"
        | "call"
        | "channel_name_change"
        | "channel_icon_change"
        | "channel_pinned_message"
        | "user_join"
        | "guild_boost"
        | "guild_boost_tier_1"
        | "guild_boost_tier_2"
        | "guild_boost_tier_3"
        | "channel_follow_add"
        | "guild_discovery_disqualified"
        | "guild_discovery_requalified"
        | "reply"
        | "chat_input_command"
        | "thread_starter_message"
        | "context_menu_command"
        | "auto_moderation_action"
        | "role_subscription_purchase"
        | "interaction_premium_upsell"
        | "stage_start"
        | "stage_end"
        | "stage_speaker"
        | "stage_topic"
        | "guild_application_premium_subscription"
      moderation_action:
        | "kick"
        | "ban"
        | "unban"
        | "timeout"
        | "warn"
        | "softban"
      overwrite_target_type: "role" | "member"
      report_status: "open" | "resolved" | "rejected"
      user_status: "online" | "idle" | "dnd" | "invisible"
      webhook_type: "incoming" | "channel_follower" | "application"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      automod_event_type: ["message_send"],
      channel_type: [
        "guild_text",
        "guild_voice",
        "guild_category",
        "guild_announcement",
        "guild_stage",
        "guild_forum",
        "dm",
        "group_dm",
        "public_thread",
        "private_thread",
        "news_thread",
      ],
      friendship_status: ["pending", "accepted"],
      invite_target_type: ["stream", "embedded_application", "none"],
      message_type: [
        "default",
        "recipient_add",
        "recipient_remove",
        "call",
        "channel_name_change",
        "channel_icon_change",
        "channel_pinned_message",
        "user_join",
        "guild_boost",
        "guild_boost_tier_1",
        "guild_boost_tier_2",
        "guild_boost_tier_3",
        "channel_follow_add",
        "guild_discovery_disqualified",
        "guild_discovery_requalified",
        "reply",
        "chat_input_command",
        "thread_starter_message",
        "context_menu_command",
        "auto_moderation_action",
        "role_subscription_purchase",
        "interaction_premium_upsell",
        "stage_start",
        "stage_end",
        "stage_speaker",
        "stage_topic",
        "guild_application_premium_subscription",
      ],
      moderation_action: ["kick", "ban", "unban", "timeout", "warn", "softban"],
      overwrite_target_type: ["role", "member"],
      report_status: ["open", "resolved", "rejected"],
      user_status: ["online", "idle", "dnd", "invisible"],
      webhook_type: ["incoming", "channel_follower", "application"],
    },
  },
} as const

export type ProfileRow = Tables<"profiles">
export type MessageRow = Tables<"messages">
export type DmMessageRow = Tables<"dm_messages">
export type FriendshipRow = Tables<"friendships">
export type UserSettingsRow = Tables<"user_settings">
