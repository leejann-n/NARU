
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "ai_characters": {
                  Row: {
                    "avatar": string | null,"cohort_variant": string,"id": string,"language": string,"name": string,"persona": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar"?: string | null,"cohort_variant": string,"id"?: string,"language": string,"name": string,"persona": string
                  }
                  Update: {
                    "avatar"?: string | null,"cohort_variant"?: string,"id"?: string,"language"?: string,"name"?: string,"persona"?: string
                  }
                  Relationships: [
                    
                  ]
                },"ai_messages": {
                  Row: {
                    "ai_generated": boolean,"body": string,"character_id": string,"correction": Json | null,"created_at": string,"id": string,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_generated"?: boolean,"body": string,"character_id": string,"correction"?: Json | null,"created_at"?: string,"id"?: string,"role": string,"user_id": string
                  }
                  Update: {
                    "ai_generated"?: boolean,"body"?: string,"character_id"?: string,"correction"?: Json | null,"created_at"?: string,"id"?: string,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_messages_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "ai_characters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ai_messages_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"ai_usage": {
                  Row: {
                    "count": number,"kst_date": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "count"?: number,"kst_date": string,"user_id": string
                  }
                  Update: {
                    "count"?: number,"kst_date"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_usage_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"answer_reactions": {
                  Row: {
                    "answer_id": string,"kind": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answer_id": string,"kind"?: string,"user_id": string
                  }
                  Update: {
                    "answer_id"?: string,"kind"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "answer_reactions_answer_id_fkey"
      columns: ["answer_id"]
isOneToOne: false
      referencedRelation: "mission_answers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "answer_reactions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"appeals": {
                  Row: {
                    "action_id": string | null,"body": string,"created_at": string,"id": string,"status": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action_id"?: string | null,"body": string,"created_at"?: string,"id"?: string,"status"?: string,"user_id": string
                  }
                  Update: {
                    "action_id"?: string | null,"body"?: string,"created_at"?: string,"id"?: string,"status"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "appeals_action_id_fkey"
      columns: ["action_id"]
isOneToOne: false
      referencedRelation: "moderation_actions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appeals_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"banned_identities": {
                  Row: {
                    "created_at": string,"identity_hash": string,"reason": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"identity_hash": string,"reason"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"identity_hash"?: string,"reason"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"blocks": {
                  Row: {
                    "blocked_id": string,"blocker_id": string,"created_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blocked_id": string,"blocker_id": string,"created_at"?: string
                  }
                  Update: {
                    "blocked_id"?: string,"blocker_id"?: string,"created_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "blocks_blocked_id_fkey"
      columns: ["blocked_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blocks_blocker_id_fkey"
      columns: ["blocker_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"bookmarks": {
                  Row: {
                    "target_id": string,"target_type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "target_id": string,"target_type": string,"user_id": string
                  }
                  Update: {
                    "target_id"?: string,"target_type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bookmarks_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"consents": {
                  Row: {
                    "granted_at": string,"id": string,"kind": string,"user_id": string,"version": number,"withdrawn_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "granted_at"?: string,"id"?: string,"kind": string,"user_id": string,"version": number,"withdrawn_at"?: string | null
                  }
                  Update: {
                    "granted_at"?: string,"id"?: string,"kind"?: string,"user_id"?: string,"version"?: number,"withdrawn_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "consents_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"daily_sentences": {
                  Row: {
                    "date": string,"example_audio_path": string | null,"id": string,"language": string,"meaning_ja": string,"meaning_ko": string,"text": string,"usage_note": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "date": string,"example_audio_path"?: string | null,"id"?: string,"language": string,"meaning_ja": string,"meaning_ko": string,"text": string,"usage_note"?: string | null
                  }
                  Update: {
                    "date"?: string,"example_audio_path"?: string | null,"id"?: string,"language"?: string,"meaning_ja"?: string,"meaning_ko"?: string,"text"?: string,"usage_note"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"evaluations": {
                  Row: {
                    "created_at": string,"evaluator_id": string,"good_point": string | null,"helpful": boolean,"id": string,"improve_point": string | null,"intonation": number,"naturalness": number,"pronunciation": number,"recording_id": string,"speed": number,"thanked": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"evaluator_id": string,"good_point"?: string | null,"helpful"?: boolean,"id"?: string,"improve_point"?: string | null,"intonation": number,"naturalness": number,"pronunciation": number,"recording_id": string,"speed": number,"thanked"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"evaluator_id"?: string,"good_point"?: string | null,"helpful"?: boolean,"id"?: string,"improve_point"?: string | null,"intonation"?: number,"naturalness"?: number,"pronunciation"?: number,"recording_id"?: string,"speed"?: number,"thanked"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "evaluations_evaluator_id_fkey"
      columns: ["evaluator_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evaluations_recording_id_fkey"
      columns: ["recording_id"]
isOneToOne: false
      referencedRelation: "recordings"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"props": NonNullable<Json>,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"props"?: NonNullable<Json>,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"props"?: NonNullable<Json>,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"evidence_holds": {
                  Row: {
                    "audio_copy_path": string | null,"created_at": string,"id": string,"report_id": string,"retain_until": string,"snapshot": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "audio_copy_path"?: string | null,"created_at"?: string,"id"?: string,"report_id": string,"retain_until"?: string,"snapshot": NonNullable<Json>
                  }
                  Update: {
                    "audio_copy_path"?: string | null,"created_at"?: string,"id"?: string,"report_id"?: string,"retain_until"?: string,"snapshot"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                },"friend_requests": {
                  Row: {
                    "created_at": string,"from_id": string,"id": string,"paid_with_token": boolean,"status": string,"to_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"from_id": string,"id"?: string,"paid_with_token"?: boolean,"status"?: string,"to_id": string
                  }
                  Update: {
                    "created_at"?: string,"from_id"?: string,"id"?: string,"paid_with_token"?: boolean,"status"?: string,"to_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "friend_requests_from_id_fkey"
      columns: ["from_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "friend_requests_to_id_fkey"
      columns: ["to_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"friendships": {
                  Row: {
                    "created_at": string,"status": string,"user_a": string,"user_b": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"status"?: string,"user_a": string,"user_b": string
                  }
                  Update: {
                    "created_at"?: string,"status"?: string,"user_a"?: string,"user_b"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "friendships_user_a_fkey"
      columns: ["user_a"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "friendships_user_b_fkey"
      columns: ["user_b"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"league_members": {
                  Row: {
                    "league_id": string,"user_id": string,"week_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "league_id": string,"user_id": string,"week_start": string
                  }
                  Update: {
                    "league_id"?: string,"user_id"?: string,"week_start"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "league_members_league_id_fkey"
      columns: ["league_id"]
isOneToOne: false
      referencedRelation: "leagues"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "league_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"leagues": {
                  Row: {
                    "cohort": string,"created_at": string,"id": string,"week_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cohort": string,"created_at"?: string,"id"?: string,"week_start": string
                  }
                  Update: {
                    "cohort"?: string,"created_at"?: string,"id"?: string,"week_start"?: string
                  }
                  Relationships: [
                    
                  ]
                },"ledger": {
                  Row: {
                    "amount": number,"created_at": string,"currency": string,"id": string,"kst_date": string,"note": string | null,"reason": string,"target_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"currency": string,"id"?: string,"kst_date": string,"note"?: string | null,"reason": string,"target_id": string,"user_id": string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"currency"?: string,"id"?: string,"kst_date"?: string,"note"?: string | null,"reason"?: string,"target_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ledger_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"legal_documents": {
                  Row: {
                    "body_md": string,"effective_at": string,"kind": string,"lang": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "body_md": string,"effective_at"?: string,"kind": string,"lang": string,"version": number
                  }
                  Update: {
                    "body_md"?: string,"effective_at"?: string,"kind"?: string,"lang"?: string,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"message_translations": {
                  Row: {
                    "ai_generated": boolean,"message_id": string,"target_lang": string,"text": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_generated"?: boolean,"message_id": string,"target_lang": string,"text": string
                  }
                  Update: {
                    "ai_generated"?: boolean,"message_id"?: string,"target_lang"?: string,"text"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "message_translations_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "messages"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "body": string,"created_at": string,"flags": NonNullable<Json>,"hidden": boolean,"id": string,"sender_id": string,"user_a": string,"user_b": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"flags"?: NonNullable<Json>,"hidden"?: boolean,"id"?: string,"sender_id": string,"user_a": string,"user_b": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"flags"?: NonNullable<Json>,"hidden"?: boolean,"id"?: string,"sender_id"?: string,"user_a"?: string,"user_b"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_user_a_fkey"
      columns: ["user_a"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_user_b_fkey"
      columns: ["user_b"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"mission_answers": {
                  Row: {
                    "age_group": string,"ai_generated": boolean,"author_id": string | null,"created_at": string,"id": string,"mission_id": string,"note": string | null,"source": string,"status": string,"text": string
                  }
                  ComputedFields: never
                  Insert: {
                    "age_group": string,"ai_generated"?: boolean,"author_id"?: string | null,"created_at"?: string,"id"?: string,"mission_id": string,"note"?: string | null,"source": string,"status"?: string,"text": string
                  }
                  Update: {
                    "age_group"?: string,"ai_generated"?: boolean,"author_id"?: string | null,"created_at"?: string,"id"?: string,"mission_id"?: string,"note"?: string | null,"source"?: string,"status"?: string,"text"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mission_answers_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mission_answers_mission_id_fkey"
      columns: ["mission_id"]
isOneToOne: false
      referencedRelation: "missions"
      referencedColumns: ["id"]
    }
                  ]
                },"mission_choices": {
                  Row: {
                    "id": string,"mission_id": string,"naturalness": string,"note_ja": string | null,"note_ko": string | null,"text": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"mission_id": string,"naturalness": string,"note_ja"?: string | null,"note_ko"?: string | null,"text": string
                  }
                  Update: {
                    "id"?: string,"mission_id"?: string,"naturalness"?: string,"note_ja"?: string | null,"note_ko"?: string | null,"text"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mission_choices_mission_id_fkey"
      columns: ["mission_id"]
isOneToOne: false
      referencedRelation: "missions"
      referencedColumns: ["id"]
    }
                  ]
                },"mission_completions": {
                  Row: {
                    "kst_date": string,"mission_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "kst_date": string,"mission_id": string,"user_id": string
                  }
                  Update: {
                    "kst_date"?: string,"mission_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mission_completions_mission_id_fkey"
      columns: ["mission_id"]
isOneToOne: false
      referencedRelation: "missions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mission_completions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"missions": {
                  Row: {
                    "category": string,"cohort_scope": string,"created_at": string,"created_by": string | null,"id": string,"interest_tags": (string)[],"language": string,"min_cohort": string,"origin": string,"situation_ja": string,"situation_ko": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"cohort_scope"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"interest_tags"?: (string)[],"language": string,"min_cohort"?: string,"origin"?: string,"situation_ja": string,"situation_ko": string
                  }
                  Update: {
                    "category"?: string,"cohort_scope"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"interest_tags"?: (string)[],"language"?: string,"min_cohort"?: string,"origin"?: string,"situation_ja"?: string,"situation_ko"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "missions_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"moderation_actions": {
                  Row: {
                    "action": string,"admin_id": string | null,"created_at": string,"id": string,"note": string | null,"report_id": string | null,"target_user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"admin_id"?: string | null,"created_at"?: string,"id"?: string,"note"?: string | null,"report_id"?: string | null,"target_user_id": string
                  }
                  Update: {
                    "action"?: string,"admin_id"?: string | null,"created_at"?: string,"id"?: string,"note"?: string | null,"report_id"?: string | null,"target_user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "moderation_actions_admin_id_fkey"
      columns: ["admin_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "moderation_actions_report_id_fkey"
      columns: ["report_id"]
isOneToOne: false
      referencedRelation: "reports"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "moderation_actions_target_user_id_fkey"
      columns: ["target_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"naru_server_secrets": {
                  Row: {
                    "name": string,"value": string
                  }
                  ComputedFields: never
                  Insert: {
                    "name": string,"value": string
                  }
                  Update: {
                    "name"?: string,"value"?: string
                  }
                  Relationships: [
                    
                  ]
                },"notifications": {
                  Row: {
                    "created_at": string,"id": string,"kind": string,"payload": NonNullable<Json>,"read_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind": string,"payload"?: NonNullable<Json>,"read_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"payload"?: NonNullable<Json>,"read_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"private_profiles": {
                  Row: {
                    "birth_date": string,"cohort": string,"cohort_updated_at": string,"gender": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "birth_date": string,"cohort": string,"cohort_updated_at"?: string,"gender"?: string | null,"user_id": string
                  }
                  Update: {
                    "birth_date"?: string,"cohort"?: string,"cohort_updated_at"?: string,"gender"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "private_profiles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "can_teach": (string)[],"country": string,"created_at": string,"hide_from_league": boolean,"id": string,"interests": (string)[],"is_demo": boolean,"learning_language": string,"level": string,"native_language": string,"nickname": string,"rp": number,"status": string,"suspended_until": string | null,"theme": string,"ui_language": string
                  }
                  ComputedFields: never
                  Insert: {
                    "can_teach"?: (string)[],"country": string,"created_at"?: string,"hide_from_league"?: boolean,"id": string,"interests"?: (string)[],"is_demo"?: boolean,"learning_language": string,"level"?: string,"native_language": string,"nickname": string,"rp"?: number,"status"?: string,"suspended_until"?: string | null,"theme"?: string,"ui_language"?: string
                  }
                  Update: {
                    "can_teach"?: (string)[],"country"?: string,"created_at"?: string,"hide_from_league"?: boolean,"id"?: string,"interests"?: (string)[],"is_demo"?: boolean,"learning_language"?: string,"level"?: string,"native_language"?: string,"nickname"?: string,"rp"?: number,"status"?: string,"suspended_until"?: string | null,"theme"?: string,"ui_language"?: string
                  }
                  Relationships: [
                    
                  ]
                },"recommendation_unlocks": {
                  Row: {
                    "count": number,"created_at": string,"id": string,"kst_date": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "count"?: number,"created_at"?: string,"id"?: string,"kst_date": string,"user_id": string
                  }
                  Update: {
                    "count"?: number,"created_at"?: string,"id"?: string,"kst_date"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recommendation_unlocks_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"recommendation_views": {
                  Row: {
                    "candidate_id": string,"kst_date": string,"position": number,"unlock_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "candidate_id": string,"kst_date": string,"position": number,"unlock_id"?: string | null,"user_id": string
                  }
                  Update: {
                    "candidate_id"?: string,"kst_date"?: string,"position"?: number,"unlock_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recommendation_views_candidate_id_fkey"
      columns: ["candidate_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recommendation_views_unlock_id_fkey"
      columns: ["unlock_id"]
isOneToOne: false
      referencedRelation: "recommendation_unlocks"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recommendation_views_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"recordings": {
                  Row: {
                    "audio_path": string,"cohort": string,"created_at": string,"duration_ms": number,"eval_count": number,"id": string,"language": string,"owner_id": string,"source": string,"source_id": string,"status": string,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "audio_path": string,"cohort": string,"created_at"?: string,"duration_ms": number,"eval_count"?: number,"id"?: string,"language": string,"owner_id": string,"source": string,"source_id": string,"status"?: string,"visibility"?: string
                  }
                  Update: {
                    "audio_path"?: string,"cohort"?: string,"created_at"?: string,"duration_ms"?: number,"eval_count"?: number,"id"?: string,"language"?: string,"owner_id"?: string,"source"?: string,"source_id"?: string,"status"?: string,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recordings_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"reports": {
                  Row: {
                    "created_at": string,"detail": string,"id": string,"reason": string,"reporter_id": string,"severity": string,"status": string,"target_id": string,"target_type": string,"target_user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"detail"?: string,"id"?: string,"reason": string,"reporter_id": string,"severity": string,"status"?: string,"target_id": string,"target_type": string,"target_user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"detail"?: string,"id"?: string,"reason"?: string,"reporter_id"?: string,"severity"?: string,"status"?: string,"target_id"?: string,"target_type"?: string,"target_user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_target_user_id_fkey"
      columns: ["target_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"slang_confirmations": {
                  Row: {
                    "slang_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "slang_id": string,"user_id": string
                  }
                  Update: {
                    "slang_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "slang_confirmations_slang_id_fkey"
      columns: ["slang_id"]
isOneToOne: false
      referencedRelation: "slang_terms"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "slang_confirmations_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"slang_terms": {
                  Row: {
                    "ai_generated": boolean,"example": string | null,"id": string,"language": string,"meaning": string,"status": string,"term": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_generated"?: boolean,"example"?: string | null,"id"?: string,"language": string,"meaning": string,"status"?: string,"term": string
                  }
                  Update: {
                    "ai_generated"?: boolean,"example"?: string | null,"id"?: string,"language"?: string,"meaning"?: string,"status"?: string,"term"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_roles": {
                  Row: {
                    "role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "role": string,"user_id": string
                  }
                  Update: {
                    "role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_roles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "country_totals_v": {
                  Row: {
                    "country": string | null,"total": number | null,"week_start": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"league_board_v": {
                  Row: {
                    "league_id": string,"rank": number | null,"user_id": string,"weekly_xp": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "league_members_league_id_fkey"
      columns: ["league_id"]
isOneToOne: false
      referencedRelation: "leagues"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "league_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "admin_decide":
{ Args: { "p_action": string,"p_note": string,"p_report": string }; Returns: Json
                           },
"admin_queue":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_resolve_appeal":
{ Args: { "p_appeal": string,"p_decision": string }; Returns: undefined
                           },
"ask_natives":
{ Args: { "p_language": string,"p_text": string }; Returns: string
                           },
"block_user":
{ Args: { "p_user": string }; Returns: undefined
                           },
"complete_profile":
{ Args: { "p_birth_date": string,"p_can_teach": (string)[],"p_consents": Json,"p_country": string,"p_gender": string,"p_interests": (string)[],"p_level": string,"p_native_language": string,"p_nickname": string,"p_ui_language": string }; Returns: Json
                           },
"confirm_slang":
{ Args: { "p_slang": string }; Returns: Json
                           },
"delete_recording":
{ Args: { "p_recording": string }; Returns: Json
                           },
"demo_browse":
{ Args: { "p_section": string }; Returns: Json
                           },
"evaluation_queue":
{ Args: Record<PropertyKey, never>; Returns: {
              "created_at": string,"duration_ms": number,"language": string,"recording_id": string
            }[]
                           },
"export_my_data":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"get_audio_url":
{ Args: { "p_recording": string }; Returns: Json
                           },
"get_recommendations":
{ Args: Record<PropertyKey, never>; Returns: {
              "blurred": boolean,"candidate_id": string,"common_interests": number,"country": string,"nickname": string,"rank_position": number
            }[]
                           },
"grant_reward":
{ Args: { "p_amount": number,"p_currency": string,"p_reason": string,"p_target_id": string,"p_user": string }; Returns: Json
                           },
"is_nickname_taken":
{ Args: { "p_nickname": string }; Returns: boolean
                           },
"league_board":
{ Args: { "p_scope": string }; Returns: {
              "country": string,"is_me": boolean,"nickname": string,"rank": number,"user_id": string,"xp": number
            }[]
                           },
"list_notifications":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"mark_notifications_read":
{ Args: { "p_ids": (string)[] }; Returns: number
                           },
"my_profile":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"naru_apply_report_actions":
{ Args: { "p_now"?: string,"p_target": string }; Returns: undefined
                           },
"naru_assert_active":
{ Args: { "p_mode"?: string }; Returns: undefined
                           },
"naru_balance":
{ Args: { "p_currency"?: string,"p_user": string }; Returns: number
                           },
"naru_ban_identities":
{ Args: { "p_reason": string,"p_user": string }; Returns: undefined
                           },
"naru_can_interact":
{ Args: { "a": string,"b": string }; Returns: boolean
                           },
"naru_can_play_path":
{ Args: { "p_path": string }; Returns: boolean
                           },
"naru_can_play_recording":
{ Args: { "p_recording": string }; Returns: boolean
                           },
"naru_cohort":
{ Args: { "p_user": string }; Returns: string
                           },
"naru_cohort_of":
{ Args: { "p_birth": string,"p_on": string }; Returns: string
                           },
"naru_const_adult_age":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_ai_chat_retention_days":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_banned_nicknames":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"naru_const_critical_suspend_reporters":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_daily_token_earn_cap":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_daily_xp_eval_limit":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_event_names":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"naru_const_free_friend_requests_per_day":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_free_recommendations_per_day":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_friend_request_expire_days":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_league_size":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_max_evaluators_per_recording":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_min_signup_age":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_more_recommendations_count":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_normal_restrict_reporters":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_normal_restrict_window_days":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_notification_forbidden_keys":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"naru_const_notification_kinds":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"naru_const_overall_ranking_size":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_signed_url_ttl_seconds":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_signup_bonus":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_slang_verify_threshold":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_token_cost_friend_request":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_token_cost_more_recommendations":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_token_reward_native_answer":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_token_reward_streak_7":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_token_reward_thanked":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_token_reward_voice_eval":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_const_xp":
{ Args: { "p_action": string }; Returns: number
                           },
"naru_expire_friend_requests":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_friend_request_cost":
{ Args: { "p_sent_today": number }; Returns: number
                           },
"naru_identity_hash":
{ Args: { "p_kind": string,"p_value": string }; Returns: string
                           },
"naru_identity_hashes":
{ Args: { "p_user": string }; Returns: (string)[]
                           },
"naru_is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"naru_kst_today":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"naru_log_event":
{ Args: { "p_name": string,"p_props"?: Json,"p_user"?: string }; Returns: undefined
                           },
"naru_my_cohort":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"naru_notify":
{ Args: { "p_kind": string,"p_payload"?: Json,"p_user": string }; Returns: undefined
                           },
"naru_purge_ai_messages":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_rank_xp":
{ Args: { "p_xp": (number)[] }; Returns: {
              "ord": number,"rk": number
            }[]
                           },
"naru_rebuild_leagues":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_recommendation_blurred":
{ Args: { "p_position": number,"p_unlocked_batches": number }; Returns: boolean
                           },
"naru_recompute_cohorts":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"naru_report_severity":
{ Args: { "p_reason": string }; Returns: string
                           },
"naru_week_start":
{ Args: { "p_day"?: string }; Returns: string
                           },
"react_answer":
{ Args: { "p_answer": string }; Returns: Json
                           },
"react_to_evaluation":
{ Args: { "p_evaluation": string,"p_helpful": boolean,"p_thanked": boolean }; Returns: Json
                           },
"record_consent":
{ Args: { "p_kind": string,"p_version": number }; Returns: undefined
                           },
"respond_friend_request":
{ Args: { "p_accept": boolean,"p_request": string }; Returns: Json
                           },
"send_friend_request":
{ Args: { "p_to": string }; Returns: Json
                           },
"send_message":
{ Args: { "p_body": string,"p_friend": string }; Returns: string
                           },
"submit_appeal":
{ Args: { "p_body": string }; Returns: string
                           },
"submit_evaluation":
{ Args: { "p_good": string,"p_improve": string,"p_intonation": number,"p_naturalness": number,"p_pronunciation": number,"p_recording": string,"p_speed": number }; Returns: Json
                           },
"submit_mission_answer":
{ Args: { "p_age_group": string,"p_mission": string,"p_note": string,"p_source": string,"p_text": string }; Returns: Json
                           },
"submit_recording":
{ Args: { "p_audio_path": string,"p_duration_ms": number,"p_language": string,"p_source": string,"p_source_id": string,"p_visibility": string }; Returns: string
                           },
"submit_report":
{ Args: { "p_detail": string,"p_reason": string,"p_target_id": string,"p_target_type": string }; Returns: string
                           },
"unblock_user":
{ Args: { "p_user": string }; Returns: undefined
                           },
"unlock_more_recommendations":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"update_my_settings":
{ Args: { "p_patch": Json }; Returns: Json
                           },
"withdraw_consent":
{ Args: { "p_kind": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
