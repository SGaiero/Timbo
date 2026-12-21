
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "bookings": {
                  Row: {
                    "cancellation_reason": string | null,"cancelled_at": string | null,"cancelled_by": string | null,"confirmed_at": string | null,"court_id": string,"created_at": string,"currency": string,"ends_at": string,"hold_expires_at": string | null,"id": string,"mp_payment_id": string | null,"mp_preference_id": string | null,"notes": string | null,"paid_amount": number | null,"paid_at": string | null,"payment_status": string,"price_total": number,"profile_id": string,"series_id": string | null,"starts_at": string,"status": Database["public"]['Enums']["booking_status"],"team_id": string | null,"updated_at": string,"venue_paid_amount": number | null,"venue_paid_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cancellation_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"confirmed_at"?: string | null,"court_id": string,"created_at"?: string,"currency"?: string,"ends_at": string,"hold_expires_at"?: string | null,"id"?: string,"mp_payment_id"?: string | null,"mp_preference_id"?: string | null,"notes"?: string | null,"paid_amount"?: number | null,"paid_at"?: string | null,"payment_status"?: string,"price_total"?: number,"profile_id": string,"series_id"?: string | null,"starts_at": string,"status"?: Database["public"]['Enums']["booking_status"],"team_id"?: string | null,"updated_at"?: string,"venue_paid_amount"?: number | null,"venue_paid_at"?: string | null
                  }
                  Update: {
                    "cancellation_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"confirmed_at"?: string | null,"court_id"?: string,"created_at"?: string,"currency"?: string,"ends_at"?: string,"hold_expires_at"?: string | null,"id"?: string,"mp_payment_id"?: string | null,"mp_preference_id"?: string | null,"notes"?: string | null,"paid_amount"?: number | null,"paid_at"?: string | null,"payment_status"?: string,"price_total"?: number,"profile_id"?: string,"series_id"?: string | null,"starts_at"?: string,"status"?: Database["public"]['Enums']["booking_status"],"team_id"?: string | null,"updated_at"?: string,"venue_paid_amount"?: number | null,"venue_paid_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "bookings_cancelled_by_fkey"
      columns: ["cancelled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_cancelled_by_fkey"
      columns: ["cancelled_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_court_id_fkey"
      columns: ["court_id"]
isOneToOne: false
      referencedRelation: "courts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"challenge_applications": {
                  Row: {
                    "applied_by": string,"challenge_id": string,"created_at": string,"id": string,"message": string | null,"status": Database["public"]['Enums']["application_status"],"team_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "applied_by": string,"challenge_id": string,"created_at"?: string,"id"?: string,"message"?: string | null,"status"?: Database["public"]['Enums']["application_status"],"team_id": string,"updated_at"?: string
                  }
                  Update: {
                    "applied_by"?: string,"challenge_id"?: string,"created_at"?: string,"id"?: string,"message"?: string | null,"status"?: Database["public"]['Enums']["application_status"],"team_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "challenge_applications_applied_by_fkey"
      columns: ["applied_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "challenge_applications_applied_by_fkey"
      columns: ["applied_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "challenge_applications_challenge_id_fkey"
      columns: ["challenge_id"]
isOneToOne: false
      referencedRelation: "challenges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "challenge_applications_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"challenge_invitations": {
                  Row: {
                    "challenge_id": string,"created_at": string,"id": string,"invited_by": string,"message": string | null,"responded_at": string | null,"status": Database["public"]['Enums']["invitation_status"],"team_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "challenge_id": string,"created_at"?: string,"id"?: string,"invited_by": string,"message"?: string | null,"responded_at"?: string | null,"status"?: Database["public"]['Enums']["invitation_status"],"team_id": string,"updated_at"?: string
                  }
                  Update: {
                    "challenge_id"?: string,"created_at"?: string,"id"?: string,"invited_by"?: string,"message"?: string | null,"responded_at"?: string | null,"status"?: Database["public"]['Enums']["invitation_status"],"team_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "challenge_invitations_challenge_id_fkey"
      columns: ["challenge_id"]
isOneToOne: false
      referencedRelation: "challenges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "challenge_invitations_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "challenge_invitations_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "challenge_invitations_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"challenges": {
                  Row: {
                    "booking_id": string | null,"city_id": number,"created_at": string,"created_by": string,"expires_at": string | null,"id": string,"notes": string | null,"split_cost": boolean,"status": Database["public"]['Enums']["challenge_status"],"team_id": string,"updated_at": string,"visibility": Database["public"]['Enums']["challenge_visibility"],"window_end": string,"window_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_id"?: string | null,"city_id": number,"created_at"?: string,"created_by": string,"expires_at"?: string | null,"id"?: string,"notes"?: string | null,"split_cost"?: boolean,"status"?: Database["public"]['Enums']["challenge_status"],"team_id": string,"updated_at"?: string,"visibility"?: Database["public"]['Enums']["challenge_visibility"],"window_end": string,"window_start": string
                  }
                  Update: {
                    "booking_id"?: string | null,"city_id"?: number,"created_at"?: string,"created_by"?: string,"expires_at"?: string | null,"id"?: string,"notes"?: string | null,"split_cost"?: boolean,"status"?: Database["public"]['Enums']["challenge_status"],"team_id"?: string,"updated_at"?: string,"visibility"?: Database["public"]['Enums']["challenge_visibility"],"window_end"?: string,"window_start"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "challenges_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: true
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "challenges_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "challenges_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "challenges_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "challenges_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"cities": {
                  Row: {
                    "id": number,"name": string,"province_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: never,"name": string,"province_id": number
                  }
                  Update: {
                    "id"?: never,"name"?: string,"province_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "cities_province_id_fkey"
      columns: ["province_id"]
isOneToOne: false
      referencedRelation: "provinces"
      referencedColumns: ["id"]
    }
                  ]
                },"court_availability": {
                  Row: {
                    "closes_at": string,"court_id": string,"id": string,"opens_at": string,"slot_minutes": number,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "closes_at": string,"court_id": string,"id"?: string,"opens_at": string,"slot_minutes"?: number,"weekday": number
                  }
                  Update: {
                    "closes_at"?: string,"court_id"?: string,"id"?: string,"opens_at"?: string,"slot_minutes"?: number,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "court_availability_court_id_fkey"
      columns: ["court_id"]
isOneToOne: false
      referencedRelation: "courts"
      referencedColumns: ["id"]
    }
                  ]
                },"court_blackouts": {
                  Row: {
                    "court_id": string,"created_at": string,"created_by": string | null,"ends_at": string,"id": string,"reason": string | null,"starts_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "court_id": string,"created_at"?: string,"created_by"?: string | null,"ends_at": string,"id"?: string,"reason"?: string | null,"starts_at": string
                  }
                  Update: {
                    "court_id"?: string,"created_at"?: string,"created_by"?: string | null,"ends_at"?: string,"id"?: string,"reason"?: string | null,"starts_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "court_blackouts_court_id_fkey"
      columns: ["court_id"]
isOneToOne: false
      referencedRelation: "courts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_blackouts_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_blackouts_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"court_rates": {
                  Row: {
                    "court_id": string,"created_at": string,"ends_at": string,"id": string,"price_per_hour": number,"starts_at": string,"weekday": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "court_id": string,"created_at"?: string,"ends_at"?: string,"id"?: string,"price_per_hour": number,"starts_at"?: string,"weekday"?: number | null
                  }
                  Update: {
                    "court_id"?: string,"created_at"?: string,"ends_at"?: string,"id"?: string,"price_per_hour"?: number,"starts_at"?: string,"weekday"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "court_rates_court_id_fkey"
      columns: ["court_id"]
isOneToOne: false
      referencedRelation: "courts"
      referencedColumns: ["id"]
    }
                  ]
                },"courts": {
                  Row: {
                    "created_at": string,"format": Database["public"]['Enums']["football_format"],"id": string,"is_active": boolean,"is_covered": boolean,"name": string,"photo_url": string | null,"sort_order": number,"surface": Database["public"]['Enums']["court_surface"],"updated_at": string,"venue_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"format": Database["public"]['Enums']["football_format"],"id"?: string,"is_active"?: boolean,"is_covered"?: boolean,"name": string,"photo_url"?: string | null,"sort_order"?: number,"surface": Database["public"]['Enums']["court_surface"],"updated_at"?: string,"venue_id": string
                  }
                  Update: {
                    "created_at"?: string,"format"?: Database["public"]['Enums']["football_format"],"id"?: string,"is_active"?: boolean,"is_covered"?: boolean,"name"?: string,"photo_url"?: string | null,"sort_order"?: number,"surface"?: Database["public"]['Enums']["court_surface"],"updated_at"?: string,"venue_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "courts_venue_id_fkey"
      columns: ["venue_id"]
isOneToOne: false
      referencedRelation: "venues"
      referencedColumns: ["id"]
    }
                  ]
                },"matches": {
                  Row: {
                    "away_score": number | null,"away_team_id": string,"booking_id": string,"challenge_id": string | null,"created_at": string,"home_score": number | null,"home_team_id": string,"id": string,"status": Database["public"]['Enums']["match_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "away_score"?: number | null,"away_team_id": string,"booking_id": string,"challenge_id"?: string | null,"created_at"?: string,"home_score"?: number | null,"home_team_id": string,"id"?: string,"status"?: Database["public"]['Enums']["match_status"],"updated_at"?: string
                  }
                  Update: {
                    "away_score"?: number | null,"away_team_id"?: string,"booking_id"?: string,"challenge_id"?: string | null,"created_at"?: string,"home_score"?: number | null,"home_team_id"?: string,"id"?: string,"status"?: Database["public"]['Enums']["match_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "matches_away_team_id_fkey"
      columns: ["away_team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: true
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_challenge_id_fkey"
      columns: ["challenge_id"]
isOneToOne: true
      referencedRelation: "challenges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_home_team_id_fkey"
      columns: ["home_team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"notification_queue": {
                  Row: {
                    "attempts": number,"body_html": string | null,"body_text": string | null,"channel": string,"claimed_at": string | null,"created_at": string,"dedupe_key": string | null,"id": string,"last_error": string | null,"payload": NonNullable<Json>,"recipient": string,"recipient_name": string | null,"scheduled_for": string,"sent_at": string | null,"status": string,"subject": string | null,"template": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"body_html"?: string | null,"body_text"?: string | null,"channel"?: string,"claimed_at"?: string | null,"created_at"?: string,"dedupe_key"?: string | null,"id"?: string,"last_error"?: string | null,"payload"?: NonNullable<Json>,"recipient": string,"recipient_name"?: string | null,"scheduled_for"?: string,"sent_at"?: string | null,"status"?: string,"subject"?: string | null,"template": string
                  }
                  Update: {
                    "attempts"?: number,"body_html"?: string | null,"body_text"?: string | null,"channel"?: string,"claimed_at"?: string | null,"created_at"?: string,"dedupe_key"?: string | null,"id"?: string,"last_error"?: string | null,"payload"?: NonNullable<Json>,"recipient"?: string,"recipient_name"?: string | null,"scheduled_for"?: string,"sent_at"?: string | null,"status"?: string,"subject"?: string | null,"template"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "account_type": Database["public"]['Enums']["account_type"] | null,"avatar_url": string | null,"city_id": number | null,"created_at": string,"full_name": string,"id": string,"is_admin": boolean,"phone": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_type"?: Database["public"]['Enums']["account_type"] | null,"avatar_url"?: string | null,"city_id"?: number | null,"created_at"?: string,"full_name": string,"id": string,"is_admin"?: boolean,"phone"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "account_type"?: Database["public"]['Enums']["account_type"] | null,"avatar_url"?: string | null,"city_id"?: number | null,"created_at"?: string,"full_name"?: string,"id"?: string,"is_admin"?: boolean,"phone"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    }
                  ]
                },"provinces": {
                  Row: {
                    "id": number,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: never,"name": string
                  }
                  Update: {
                    "id"?: never,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"team_invitations": {
                  Row: {
                    "created_at": string,"id": string,"invited_by": string,"message": string | null,"profile_id": string,"responded_at": string | null,"status": Database["public"]['Enums']["invitation_status"],"team_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"invited_by": string,"message"?: string | null,"profile_id": string,"responded_at"?: string | null,"status"?: Database["public"]['Enums']["invitation_status"],"team_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"invited_by"?: string,"message"?: string | null,"profile_id"?: string,"responded_at"?: string | null,"status"?: Database["public"]['Enums']["invitation_status"],"team_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "team_invitations_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_invitations_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_invitations_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_invitations_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_invitations_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"team_invite_uses": {
                  Row: {
                    "invite_id": string,"profile_id": string,"used_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "invite_id": string,"profile_id": string,"used_at"?: string
                  }
                  Update: {
                    "invite_id"?: string,"profile_id"?: string,"used_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "team_invite_uses_invite_id_fkey"
      columns: ["invite_id"]
isOneToOne: false
      referencedRelation: "team_invites"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_invite_uses_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_invite_uses_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"team_invites": {
                  Row: {
                    "created_at": string,"created_by": string,"expires_at": string | null,"id": string,"max_uses": number | null,"revoked_at": string | null,"team_id": string,"token": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by": string,"expires_at"?: string | null,"id"?: string,"max_uses"?: number | null,"revoked_at"?: string | null,"team_id": string,"token"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string,"expires_at"?: string | null,"id"?: string,"max_uses"?: number | null,"revoked_at"?: string | null,"team_id"?: string,"token"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "team_invites_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_invites_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_invites_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"team_members": {
                  Row: {
                    "formation_slot": number | null,"jersey_number": number | null,"joined_at": string,"member_role": Database["public"]['Enums']["team_member_role"],"profile_id": string,"status": Database["public"]['Enums']["team_member_status"],"team_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "formation_slot"?: number | null,"jersey_number"?: number | null,"joined_at"?: string,"member_role"?: Database["public"]['Enums']["team_member_role"],"profile_id": string,"status"?: Database["public"]['Enums']["team_member_status"],"team_id": string
                  }
                  Update: {
                    "formation_slot"?: number | null,"jersey_number"?: number | null,"joined_at"?: string,"member_role"?: Database["public"]['Enums']["team_member_role"],"profile_id"?: string,"status"?: Database["public"]['Enums']["team_member_status"],"team_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "team_members_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_members_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_members_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"teams": {
                  Row: {
                    "city_id": number,"created_at": string,"created_by": string,"description": string | null,"format": Database["public"]['Enums']["football_format"],"formation_preset": string | null,"id": string,"logo_url": string | null,"name": string,"slug": string,"status": Database["public"]['Enums']["team_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "city_id": number,"created_at"?: string,"created_by": string,"description"?: string | null,"format": Database["public"]['Enums']["football_format"],"formation_preset"?: string | null,"id"?: string,"logo_url"?: string | null,"name": string,"slug": string,"status"?: Database["public"]['Enums']["team_status"],"updated_at"?: string
                  }
                  Update: {
                    "city_id"?: number,"created_at"?: string,"created_by"?: string,"description"?: string | null,"format"?: Database["public"]['Enums']["football_format"],"formation_preset"?: string | null,"id"?: string,"logo_url"?: string | null,"name"?: string,"slug"?: string,"status"?: Database["public"]['Enums']["team_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "teams_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teams_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teams_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"device_push_tokens": {
                  Row: {
                    "created_at": string,"id": string,"platform": string,"profile_id": string,"token": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"platform": string,"profile_id": string,"token": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"platform"?: string,"profile_id"?: string,"token"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "device_push_tokens_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_notifications": {
                  Row: {
                    "body": string | null,"booking_id": string | null,"created_at": string,"href": string | null,"id": string,"kind": string,"profile_id": string,"read_at": string | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"booking_id"?: string | null,"created_at"?: string,"href"?: string | null,"id"?: string,"kind": string,"profile_id": string,"read_at"?: string | null,"title": string
                  }
                  Update: {
                    "body"?: string | null,"booking_id"?: string | null,"created_at"?: string,"href"?: string | null,"id"?: string,"kind"?: string,"profile_id"?: string,"read_at"?: string | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_notifications_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_notifications_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"venue_staff": {
                  Row: {
                    "created_at": string,"profile_id": string,"staff_role": Database["public"]['Enums']["staff_role"],"venue_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"profile_id": string,"staff_role"?: Database["public"]['Enums']["staff_role"],"venue_id": string
                  }
                  Update: {
                    "created_at"?: string,"profile_id"?: string,"staff_role"?: Database["public"]['Enums']["staff_role"],"venue_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "venue_staff_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "venue_staff_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "venue_staff_venue_id_fkey"
      columns: ["venue_id"]
isOneToOne: false
      referencedRelation: "venues"
      referencedColumns: ["id"]
    }
                  ]
                },"venue_payments": {
                  Row: {
                    "amount": number,"created_at": string,"created_by": string | null,"currency": string,"days_granted": number,"external_id": string | null,"id": string,"period_end": string | null,"period_start": string | null,"preference_id": string | null,"provider": string,"raw_payload": NonNullable<Json>,"status": string,"venue_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"days_granted"?: number,"external_id"?: string | null,"id"?: string,"period_end"?: string | null,"period_start"?: string | null,"preference_id"?: string | null,"provider"?: string,"raw_payload"?: NonNullable<Json>,"status": string,"venue_id": string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"days_granted"?: number,"external_id"?: string | null,"id"?: string,"period_end"?: string | null,"period_start"?: string | null,"preference_id"?: string | null,"provider"?: string,"raw_payload"?: NonNullable<Json>,"status"?: string,"venue_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "venue_payments_venue_id_fkey"
      columns: ["venue_id"]
isOneToOne: false
      referencedRelation: "venues"
      referencedColumns: ["id"]
    }
                  ]
                },"venues": {
                  Row: {
                    "active_until": string | null,"address": string,"auto_confirm": boolean,"cancellation_hours": number,"city_id": number,"cover_url": string | null,"created_at": string,"deposit_percent": number,"description": string | null,"id": string,"lat": number | null,"lng": number | null,"mp_connected": boolean,"name": string,"phone": string | null,"slug": string,"status": Database["public"]['Enums']["venue_status"],"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active_until"?: string | null,"address": string,"auto_confirm"?: boolean,"cancellation_hours"?: number,"city_id": number,"cover_url"?: string | null,"created_at"?: string,"deposit_percent"?: number,"description"?: string | null,"id"?: string,"lat"?: number | null,"lng"?: number | null,"mp_connected"?: boolean,"name": string,"phone"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["venue_status"],"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "active_until"?: string | null,"address"?: string,"auto_confirm"?: boolean,"cancellation_hours"?: number,"city_id"?: number,"cover_url"?: string | null,"created_at"?: string,"deposit_percent"?: number,"description"?: string | null,"id"?: string,"lat"?: number | null,"lng"?: number | null,"mp_connected"?: boolean,"name"?: string,"phone"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["venue_status"],"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "venues_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    }
                  ]
                }
                ,"friendships": {
  Row: { "addressee_id": string,"created_at": string,"id": string,"requester_id": string,"status": string,"updated_at": string }
  ComputedFields: never
  Insert: { "addressee_id": string,"created_at"?: string,"id"?: string,"requester_id": string,"status"?: string,"updated_at"?: string }
  Update: { "addressee_id"?: string,"created_at"?: string,"id"?: string,"requester_id"?: string,"status"?: string,"updated_at"?: string }
  Relationships: []
},"booking_series": {
  Row: { "court_id": string,"created_at": string,"created_by": string | null,"customer_name": string,"customer_phone": string | null,"ends_time": string,"id": string,"notes": string | null,"starts_time": string,"venue_id": string,"weekday": number }
  ComputedFields: never
  Insert: { "court_id": string,"created_at"?: string,"created_by"?: string | null,"customer_name": string,"customer_phone"?: string | null,"ends_time": string,"id"?: string,"notes"?: string | null,"starts_time": string,"venue_id": string,"weekday": number }
  Update: { "court_id"?: string,"created_at"?: string,"created_by"?: string | null,"customer_name"?: string,"customer_phone"?: string | null,"ends_time"?: string,"id"?: string,"notes"?: string | null,"starts_time"?: string,"venue_id"?: string,"weekday"?: number }
  Relationships: []
},"booking_payments": {
                  Row: {
                    "amount": number,"booking_id": string,"created_at": string,"currency": string,"external_id": string | null,"id": string,"preference_id": string | null,"provider": string,"raw_payload": NonNullable<Json>,"refunded_at": string | null,"status": string,"team_id": string | null,"team_side": string | null,"venue_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"booking_id": string,"created_at"?: string,"currency"?: string,"external_id"?: string | null,"id"?: string,"preference_id"?: string | null,"provider"?: string,"raw_payload"?: NonNullable<Json>,"refunded_at"?: string | null,"status": string,"team_id"?: string | null,"team_side"?: string | null,"venue_id": string
                  }
                  Update: {
                    "amount"?: number,"booking_id"?: string,"created_at"?: string,"currency"?: string,"external_id"?: string | null,"id"?: string,"preference_id"?: string | null,"provider"?: string,"raw_payload"?: NonNullable<Json>,"refunded_at"?: string | null,"status"?: string,"team_id"?: string | null,"team_side"?: string | null,"venue_id"?: string
                  }
                  Relationships: []
                },"venue_mercadopago_accounts": {
                  Row: {
                    "access_token": string,"connected_by": string | null,"connection_type": string,"created_at": string,"expires_at": string | null,"mp_email": string | null,"mp_nickname": string | null,"mp_user_id": string | null,"public_key": string | null,"refresh_token": string | null,"updated_at": string,"venue_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "access_token": string,"connected_by"?: string | null,"connection_type"?: string,"created_at"?: string,"expires_at"?: string | null,"mp_email"?: string | null,"mp_nickname"?: string | null,"mp_user_id"?: string | null,"public_key"?: string | null,"refresh_token"?: string | null,"updated_at"?: string,"venue_id": string
                  }
                  Update: {
                    "access_token"?: string,"connected_by"?: string | null,"connection_type"?: string,"created_at"?: string,"expires_at"?: string | null,"mp_email"?: string | null,"mp_nickname"?: string | null,"mp_user_id"?: string | null,"public_key"?: string | null,"refresh_token"?: string | null,"updated_at"?: string,"venue_id"?: string
                  }
                  Relationships: []
                },"tournaments": {
                  Row: {
                    "created_at": string,"created_by": string | null,"description": string | null,"ends_on": string | null,"entry_fee": number,"format": Database["public"]['Enums']["football_format"],"id": string,"max_teams": number,"name": string,"prize_description": string | null,"starts_on": string | null,"status": string,"tournament_type": string,"updated_at": string,"venue_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"ends_on"?: string | null,"entry_fee"?: number,"format"?: Database["public"]['Enums']["football_format"],"id"?: string,"max_teams"?: number,"name": string,"prize_description"?: string | null,"starts_on"?: string | null,"status"?: string,"tournament_type": string,"updated_at"?: string,"venue_id": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"ends_on"?: string | null,"entry_fee"?: number,"format"?: Database["public"]['Enums']["football_format"],"id"?: string,"max_teams"?: number,"name"?: string,"prize_description"?: string | null,"starts_on"?: string | null,"status"?: string,"tournament_type"?: string,"updated_at"?: string,"venue_id"?: string
                  }
                  Relationships: [
                    {
                      foreignKeyName: "tournaments_venue_id_fkey"
                      columns: ["venue_id"]
                      isOneToOne: false
                      referencedRelation: "venues"
                      referencedColumns: ["id"]
                    }
                  ]
                },"tournament_teams": {
                  Row: {
                    "created_at": string,"id": string,"registered_by": string | null,"seed": number | null,"status": string,"team_id": string,"tournament_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"registered_by"?: string | null,"seed"?: number | null,"status"?: string,"team_id": string,"tournament_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"registered_by"?: string | null,"seed"?: number | null,"status"?: string,"team_id"?: string,"tournament_id"?: string
                  }
                  Relationships: [
                    {
                      foreignKeyName: "tournament_teams_team_id_fkey"
                      columns: ["team_id"]
                      isOneToOne: false
                      referencedRelation: "teams"
                      referencedColumns: ["id"]
                    },{
                      foreignKeyName: "tournament_teams_tournament_id_fkey"
                      columns: ["tournament_id"]
                      isOneToOne: false
                      referencedRelation: "tournaments"
                      referencedColumns: ["id"]
                    }
                  ]
                },"tournament_matches": {
                  Row: {
                    "away_score": number | null,"away_team_id": string | null,"court_id": string | null,"created_at": string,"home_score": number | null,"home_team_id": string | null,"id": string,"match_order": number,"next_match_id": string | null,"next_match_slot": string | null,"round": number,"scheduled_at": string | null,"status": string,"tournament_id": string,"updated_at": string,"winner_team_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "away_score"?: number | null,"away_team_id"?: string | null,"court_id"?: string | null,"created_at"?: string,"home_score"?: number | null,"home_team_id"?: string | null,"id"?: string,"match_order"?: number,"next_match_id"?: string | null,"next_match_slot"?: string | null,"round": number,"scheduled_at"?: string | null,"status"?: string,"tournament_id": string,"updated_at"?: string,"winner_team_id"?: string | null
                  }
                  Update: {
                    "away_score"?: number | null,"away_team_id"?: string | null,"court_id"?: string | null,"created_at"?: string,"home_score"?: number | null,"home_team_id"?: string | null,"id"?: string,"match_order"?: number,"next_match_id"?: string | null,"next_match_slot"?: string | null,"round"?: number,"scheduled_at"?: string | null,"status"?: string,"tournament_id"?: string,"updated_at"?: string,"winner_team_id"?: string | null
                  }
                  Relationships: [
                    {
                      foreignKeyName: "tournament_matches_tournament_id_fkey"
                      columns: ["tournament_id"]
                      isOneToOne: false
                      referencedRelation: "tournaments"
                      referencedColumns: ["id"]
                    }
                  ]
                }
          }
          Views: {
            "public_profiles": {
                  Row: {
                    "avatar_url": string | null,"city_id": number | null,"full_name": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                           "avatar_url"?: string | null,"city_id"?: number | null,"full_name"?: string | null,"id"?: string | null
                         }
                        Update: {
                           "avatar_url"?: string | null,"city_id"?: number | null,"full_name"?: string | null,"id"?: string | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "profiles_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "apply_to_challenge":
{ Args: { "p_challenge_id": string,"p_message"?: string,"p_team_id": string }; Returns: {
              "applied_by": string,
"challenge_id": string,
"created_at": string,
"id": string,
"message": string | null,
"status": Database["public"]['Enums']["application_status"],
"team_id": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "challenge_applications"
        isOneToOne: true
        isSetofReturn: false
      } },
"attach_booking_to_challenge":
{ Args: { "p_booking_id": string,"p_challenge_id": string }; Returns: {
              "booking_id": string | null,
"city_id": number,
"created_at": string,
"created_by": string,
"expires_at": string | null,
"id": string,
"notes": string | null,
"split_cost": boolean,
"status": Database["public"]['Enums']["challenge_status"],
"team_id": string,
"updated_at": string,
"visibility": Database["public"]['Enums']["challenge_visibility"],
"window_end": string,
"window_start": string
            }
                          SetofOptions: {
        from: "*"
        to: "challenges"
        isOneToOne: true
        isSetofReturn: false
      } },
"auto_complete_bookings":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"available_slots":
{ Args: { "p_court_id": string,"p_date": string }; Returns: {
              "price": number,"slot_end": string,"slot_start": string
            }[]
                           },
"booking_contacts":
{ Args: { "p_booking_ids": (string)[] }; Returns: {
              "booking_id": string,"full_name": string,"phone": string
            }[]
                           },
"cancel_booking":
{ Args: { "p_booking_id": string,"p_reason"?: string }; Returns: {
              "cancellation_reason": string | null,
"cancelled_at": string | null,
"cancelled_by": string | null,
"confirmed_at": string | null,
"court_id": string,
"created_at": string,
"currency": string,
"ends_at": string,
"hold_expires_at": string | null,
"id": string,
"mp_payment_id": string | null,
"mp_preference_id": string | null,
"notes": string | null,
"paid_amount": number | null,
"paid_at": string | null,
"payment_status": string,
"price_total": number,
"profile_id": string,
"series_id": string | null,
"starts_at": string,
"status": Database["public"]['Enums']["booking_status"],
"team_id": string | null,
"updated_at": string,
"venue_paid_amount": number | null,
"venue_paid_at": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "bookings"
        isOneToOne: true
        isSetofReturn: false
      } },
"cancel_challenge":
{ Args: { "p_challenge_id": string }; Returns: {
              "booking_id": string | null,
"city_id": number,
"created_at": string,
"created_by": string,
"expires_at": string | null,
"id": string,
"notes": string | null,
"split_cost": boolean,
"status": Database["public"]['Enums']["challenge_status"],
"team_id": string,
"updated_at": string,
"visibility": Database["public"]['Enums']["challenge_visibility"],
"window_end": string,
"window_start": string
            }
                          SetofOptions: {
        from: "*"
        to: "challenges"
        isOneToOne: true
        isSetofReturn: false
      } },
"cancel_challenge_invitation":
{ Args: { "p_invitation_id": string }; Returns: {
              "challenge_id": string,
"created_at": string,
"id": string,
"invited_by": string,
"message": string | null,
"responded_at": string | null,
"status": Database["public"]['Enums']["invitation_status"],
"team_id": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "challenge_invitations"
        isOneToOne: true
        isSetofReturn: false
      } },
"cancel_team_invitation":
{ Args: { "p_invitation_id": string }; Returns: {
              "created_at": string,
"id": string,
"invited_by": string,
"message": string | null,
"profile_id": string,
"responded_at": string | null,
"status": Database["public"]['Enums']["invitation_status"],
"team_id": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "team_invitations"
        isOneToOne: true
        isSetofReturn: false
      } },
"claim_notification_batch":
{ Args: { "p_limit"?: number }; Returns: {
              "attempts": number,
"body_html": string | null,
"body_text": string | null,
"channel": string,
"claimed_at": string | null,
"created_at": string,
"dedupe_key": string | null,
"id": string,
"last_error": string | null,
"payload": NonNullable<Json>,
"recipient": string,
"recipient_name": string | null,
"scheduled_for": string,
"sent_at": string | null,
"status": string,
"subject": string | null,
"template": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "notification_queue"
        isOneToOne: false
        isSetofReturn: true
      } },
"confirm_booking":
{ Args: { "p_booking_id": string }; Returns: {
              "cancellation_reason": string | null,
"cancelled_at": string | null,
"cancelled_by": string | null,
"confirmed_at": string | null,
"court_id": string,
"created_at": string,
"currency": string,
"ends_at": string,
"hold_expires_at": string | null,
"id": string,
"mp_payment_id": string | null,
"mp_preference_id": string | null,
"notes": string | null,
"paid_amount": number | null,
"paid_at": string | null,
"payment_status": string,
"price_total": number,
"profile_id": string,
"series_id": string | null,
"starts_at": string,
"status": Database["public"]['Enums']["booking_status"],
"team_id": string | null,
"updated_at": string,
"venue_paid_amount": number | null,
"venue_paid_at": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "bookings"
        isOneToOne: true
        isSetofReturn: false
      } },
"court_price_for":
{ Args: { "p_court_id": string,"p_start": string }; Returns: number
                           },
"create_booking":
{ Args: { "p_court_id": string,"p_ends_at": string,"p_notes"?: string,"p_require_payment"?: boolean,"p_starts_at": string,"p_team_id"?: string }; Returns: {
              "cancellation_reason": string | null,
"cancelled_at": string | null,
"cancelled_by": string | null,
"confirmed_at": string | null,
"court_id": string,
"created_at": string,
"currency": string,
"ends_at": string,
"hold_expires_at": string | null,
"id": string,
"mp_payment_id": string | null,
"mp_preference_id": string | null,
"notes": string | null,
"paid_amount": number | null,
"paid_at": string | null,
"payment_status": string,
"price_total": number,
"profile_id": string,
"series_id": string | null,
"starts_at": string,
"status": Database["public"]['Enums']["booking_status"],
"team_id": string | null,
"updated_at": string,
"venue_paid_amount": number | null,
"venue_paid_at": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "bookings"
        isOneToOne: true
        isSetofReturn: false
      } },
"create_team":
{ Args: { "p_city_id": number,"p_description"?: string,"p_format": Database["public"]['Enums']["football_format"],"p_name": string }; Returns: {
              "city_id": number,
"created_at": string,
"created_by": string,
"description": string | null,
"format": Database["public"]['Enums']["football_format"],
"formation_preset": string | null,
"id": string,
"logo_url": string | null,
"name": string,
"slug": string,
"status": Database["public"]['Enums']["team_status"],
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "teams"
        isOneToOne: true
        isSetofReturn: false
      } },
"create_venue":
{ Args: { "p_address": string,"p_city_id": number,"p_description"?: string,"p_lat"?: number,"p_lng"?: number,"p_name": string,"p_phone"?: string }; Returns: {
              "address": string,
"auto_confirm": boolean,
"cancellation_hours": number,
"city_id": number,
"cover_url": string | null,
"created_at": string,
"description": string | null,
"id": string,
"lat": number | null,
"lng": number | null,
"name": string,
"phone": string | null,
"slug": string,
"status": Database["public"]['Enums']["venue_status"],
"timezone": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "venues"
        isOneToOne: true
        isSetofReturn: false
      } },
"expire_pending_bookings":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"internal_confirm_application":
{ Args: { "p_application_id": string }; Returns: {
              "away_score": number | null,
"away_team_id": string,
"booking_id": string,
"challenge_id": string | null,
"created_at": string,
"home_score": number | null,
"home_team_id": string,
"id": string,
"status": Database["public"]['Enums']["match_status"],
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "matches"
        isOneToOne: true
        isSetofReturn: false
      } },
"invite_player_to_team":
{ Args: { "p_message"?: string,"p_profile_id": string,"p_team_id": string }; Returns: {
              "created_at": string,
"id": string,
"invited_by": string,
"message": string | null,
"profile_id": string,
"responded_at": string | null,
"status": Database["public"]['Enums']["invitation_status"],
"team_id": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "team_invitations"
        isOneToOne: true
        isSetofReturn: false
      } },
"invite_team_to_challenge":
{ Args: { "p_challenge_id": string,"p_message"?: string,"p_team_id": string }; Returns: {
              "challenge_id": string,
"created_at": string,
"id": string,
"invited_by": string,
"message": string | null,
"responded_at": string | null,
"status": Database["public"]['Enums']["invitation_status"],
"team_id": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "challenge_invitations"
        isOneToOne: true
        isSetofReturn: false
      } },
"is_court_public":
{ Args: { "p_court_id": string }; Returns: boolean
                           },
"is_court_staff":
{ Args: { "p_court_id": string }; Returns: boolean
                           },
"is_match_participant":
{ Args: { "p_booking_id": string }; Returns: boolean
                           },
"is_team_captain":
{ Args: { "p_team_id": string }; Returns: boolean
                           },
"is_team_member":
{ Args: { "p_team_id": string }; Returns: boolean
                           },
"is_venue_owner":
{ Args: { "p_venue_id": string }; Returns: boolean
                           },
"is_venue_staff":
{ Args: { "p_venue_id": string }; Returns: boolean
                           },
"join_team":
{ Args: { "p_token": string }; Returns: {
              "city_id": number,
"created_at": string,
"created_by": string,
"description": string | null,
"format": Database["public"]['Enums']["football_format"],
"formation_preset": string | null,
"id": string,
"logo_url": string | null,
"name": string,
"slug": string,
"status": Database["public"]['Enums']["team_status"],
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "teams"
        isOneToOne: true
        isSetofReturn: false
      } },
"leave_team":
{ Args: { "p_team_id": string }; Returns: undefined
                           },
"search_players_for_friend":
{ Args: { "p_query": string }; Returns: { "avatar_url": string | null,"city_name": string,"friendship_id": string | null,"friendship_status": string | null,"full_name": string,"is_requester": boolean,"profile_id": string }[] },
"send_friend_request":
{ Args: { "p_target_id": string }; Returns: Database["public"]["Tables"]["friendships"]["Row"] },
"respond_friend_request":
{ Args: { "p_accept": boolean,"p_friendship_id": string }; Returns: Database["public"]["Tables"]["friendships"]["Row"] },
"remove_friend":
{ Args: { "p_friendship_id": string }; Returns: undefined },
"mark_booking_venue_paid":
{ Args: { "p_amount"?: number,"p_booking_id": string }; Returns: Database["public"]["Tables"]["bookings"]["Row"] },
"list_sent_team_invitations":
{ Args: { "p_team_id": string }; Returns: {
              "avatar_url": string,"created_at": string,"full_name": string,"id": string,"message": string,"profile_id": string
            }[]
                           },
"add_venue_staff":
{ Args: { "p_email": string,"p_role"?: Database["public"]['Enums']["staff_role"],"p_venue_id": string }; Returns: {
              "created_at": string,
"profile_id": string,
"staff_role": Database["public"]['Enums']["staff_role"],
"venue_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "venue_staff"
        isOneToOne: true
        isSetofReturn: false
      } },
"record_match_score":
{ Args: { "p_away_score": number,"p_home_score": number,"p_match_id": string }; Returns: {
              "away_score": number | null,
"away_team_id": string,
"booking_id": string,
"challenge_id": string | null,
"created_at": string,
"home_score": number | null,
"home_team_id": string,
"id": string,
"status": Database["public"]['Enums']["match_status"],
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "matches"
        isOneToOne: true
        isSetofReturn: false
      } },
"remove_venue_staff":
{ Args: { "p_profile_id": string,"p_venue_id": string }; Returns: undefined
                           },
"respond_application":
{ Args: { "p_accept": boolean,"p_application_id": string }; Returns: {
              "away_score": number | null,
"away_team_id": string,
"booking_id": string,
"challenge_id": string | null,
"created_at": string,
"home_score": number | null,
"home_team_id": string,
"id": string,
"status": Database["public"]['Enums']["match_status"],
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "matches"
        isOneToOne: true
        isSetofReturn: false
      } },
"respond_challenge_invitation":
{ Args: { "p_accept": boolean,"p_invitation_id": string }; Returns: {
              "applied_by": string,
"challenge_id": string,
"created_at": string,
"id": string,
"message": string | null,
"status": Database["public"]['Enums']["application_status"],
"team_id": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "challenge_applications"
        isOneToOne: true
        isSetofReturn: false
      } },
"respond_team_invitation":
{ Args: { "p_accept": boolean,"p_invitation_id": string }; Returns: {
              "city_id": number,
"created_at": string,
"created_by": string,
"description": string | null,
"format": Database["public"]['Enums']["football_format"],
"formation_preset": string | null,
"id": string,
"logo_url": string | null,
"name": string,
"slug": string,
"status": Database["public"]['Enums']["team_status"],
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "teams"
        isOneToOne: true
        isSetofReturn: false
      } },
"search_invitable_players":
{ Args: { "p_query": string,"p_team_id": string }; Returns: {
              "avatar_url": string,"city_name": string,"full_name": string,"has_pending_invitation": boolean,"profile_id": string
            }[]
                           },
"search_invitable_teams":
{ Args: { "p_challenge_id": string,"p_query": string }; Returns: {
              "captain_name": string,"city_name": string,"description": string,"format": Database["public"]['Enums']["football_format"],"has_application": boolean,"has_pending_invitation": boolean,"logo_url": string,"member_count": number,"name": string,"team_id": string
            }[]
                           },
"set_booking_outcome":
{ Args: { "p_booking_id": string,"p_status": Database["public"]['Enums']["booking_status"] }; Returns: {
              "cancellation_reason": string | null,
"cancelled_at": string | null,
"cancelled_by": string | null,
"confirmed_at": string | null,
"court_id": string,
"created_at": string,
"currency": string,
"ends_at": string,
"hold_expires_at": string | null,
"id": string,
"mp_payment_id": string | null,
"mp_preference_id": string | null,
"notes": string | null,
"paid_amount": number | null,
"paid_at": string | null,
"payment_status": string,
"price_total": number,
"profile_id": string,
"series_id": string | null,
"starts_at": string,
"status": Database["public"]['Enums']["booking_status"],
"team_id": string | null,
"updated_at": string,
"venue_paid_amount": number | null,
"venue_paid_at": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "bookings"
        isOneToOne: true
        isSetofReturn: false
      } },
"shares_team_with":
{ Args: { "p_profile_id": string }; Returns: boolean
                           },
"team_roster":
{ Args: { "p_team_id": string }; Returns: {
              "avatar_url": string,"formation_slot": number,"full_name": string,"jersey_number": number,"joined_at": string,"member_role": Database["public"]['Enums']["team_member_role"],"profile_id": string,"status": Database["public"]['Enums']["team_member_status"]
            }[]
                           },
"admin_grant_venue_days":
{ Args: { "p_amount"?: number,"p_days"?: number,"p_venue_id": string }; Returns: {
              "active_until": string | null,
"address": string,
"auto_confirm": boolean,
"cancellation_hours": number,
"city_id": number,
"cover_url": string | null,
"created_at": string,
"description": string | null,
"id": string,
"lat": number | null,
"lng": number | null,
"name": string,
"phone": string | null,
"slug": string,
"status": Database["public"]['Enums']["venue_status"],
"timezone": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "venues"
        isOneToOne: true
        isSetofReturn: false
      } },
"admin_set_venue_status":
{ Args: { "p_status": Database["public"]['Enums']["venue_status"],"p_venue_id": string }; Returns: {
              "active_until": string | null,
"address": string,
"auto_confirm": boolean,
"cancellation_hours": number,
"city_id": number,
"cover_url": string | null,
"created_at": string,
"description": string | null,
"id": string,
"lat": number | null,
"lng": number | null,
"name": string,
"phone": string | null,
"slug": string,
"status": Database["public"]['Enums']["venue_status"],
"timezone": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "venues"
        isOneToOne: true
        isSetofReturn: false
      } },
"apply_booking_payment":
{ Args: { "p_amount": number,"p_booking_id": string,"p_external_id": string,"p_preference_id": string,"p_raw_payload"?: NonNullable<Json> }; Returns: {
              "cancellation_reason": string | null,
"cancelled_at": string | null,
"cancelled_by": string | null,
"confirmed_at": string | null,
"court_id": string,
"created_at": string,
"currency": string,
"ends_at": string,
"hold_expires_at": string | null,
"id": string,
"mp_payment_id": string | null,
"mp_preference_id": string | null,
"notes": string | null,
"paid_amount": number | null,
"paid_at": string | null,
"payment_status": string,
"price_total": number,
"profile_id": string,
"series_id": string | null,
"starts_at": string,
"status": Database["public"]['Enums']["booking_status"],
"team_id": string | null,
"updated_at": string,
"venue_paid_amount": number | null,
"venue_paid_at": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "bookings"
        isOneToOne: true
        isSetofReturn: false
      } },
"apply_challenge_split_payment":
{ Args: { "p_amount": number,"p_challenge_id": string,"p_external_id": string,"p_preference_id": string,"p_raw_payload"?: NonNullable<Json>,"p_side": string,"p_team_id": string }; Returns: {
              "already_matched": boolean,"booking_id": string,"match_id": string | null
            }[]
                           },
"apply_match_split_payment":
{ Args: { "p_amount": number,"p_external_id": string,"p_match_id": string,"p_preference_id": string,"p_raw_payload"?: NonNullable<Json>,"p_team_id": string }; Returns: {
              "cancellation_reason": string | null,
"cancelled_at": string | null,
"cancelled_by": string | null,
"confirmed_at": string | null,
"court_id": string,
"created_at": string,
"currency": string,
"ends_at": string,
"hold_expires_at": string | null,
"id": string,
"mp_payment_id": string | null,
"mp_preference_id": string | null,
"notes": string | null,
"paid_amount": number | null,
"paid_at": string | null,
"payment_status": string,
"price_total": number,
"profile_id": string,
"series_id": string | null,
"starts_at": string,
"status": Database["public"]['Enums']["booking_status"],
"team_id": string | null,
"updated_at": string,
"venue_paid_amount": number | null,
"venue_paid_at": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "bookings"
        isOneToOne: true
        isSetofReturn: false
      } },
"apply_venue_subscription_payment":
{ Args: { "p_amount": number,"p_days"?: number,"p_external_id": string,"p_preference_id": string,"p_raw_payload"?: NonNullable<Json>,"p_venue_id": string }; Returns: {
              "active_until": string | null,
"address": string,
"auto_confirm": boolean,
"cancellation_hours": number,
"city_id": number,
"cover_url": string | null,
"created_at": string,
"description": string | null,
"id": string,
"lat": number | null,
"lng": number | null,
"name": string,
"phone": string | null,
"slug": string,
"status": Database["public"]['Enums']["venue_status"],
"timezone": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "venues"
        isOneToOne: true
        isSetofReturn: false
      } },
"expire_venue_subscriptions":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"set_venue_visibility":
{ Args: { "p_publish": boolean,"p_venue_id": string }; Returns: {
              "active_until": string | null,
"address": string,
"auto_confirm": boolean,
"cancellation_hours": number,
"city_id": number,
"cover_url": string | null,
"created_at": string,
"description": string | null,
"id": string,
"lat": number | null,
"lng": number | null,
"name": string,
"phone": string | null,
"slug": string,
"status": Database["public"]['Enums']["venue_status"],
"timezone": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "venues"
        isOneToOne: true
        isSetofReturn: false
      } },
"team_summaries":
{ Args: { "p_team_ids": (string)[] }; Returns: {
              "captain_name": string,"member_count": number,"played": number,"team_id": string,"wins": number
            }[]
                           }
          }
          Enums: {
            "account_type": "player"|"venue","application_status": "pending"|"accepted"|"rejected"|"withdrawn","booking_status": "pending"|"confirmed"|"cancelled"|"completed"|"no_show"|"expired","challenge_status": "open"|"negotiating"|"matched"|"cancelled"|"expired","challenge_visibility": "public"|"private","court_surface": "synthetic"|"natural"|"hybrid"|"hard","football_format": "f5"|"f7"|"f8"|"f11","invitation_status": "pending"|"accepted"|"declined"|"cancelled","match_status": "scheduled"|"confirmed"|"played"|"cancelled","staff_role": "owner"|"manager","team_member_role": "captain"|"player","team_member_status": "active"|"left","team_status": "active"|"archived","venue_status": "draft"|"active"|"suspended"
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
  "public": {
          Enums: {
            "account_type": ["player", "venue"],"application_status": ["pending", "accepted", "rejected", "withdrawn"],"booking_status": ["pending", "confirmed", "cancelled", "completed", "no_show", "expired"],"challenge_status": ["open", "negotiating", "matched", "cancelled", "expired"],"challenge_visibility": ["public", "private"],"court_surface": ["synthetic", "natural", "hybrid", "hard"],"football_format": ["f5", "f7", "f8", "f11"],"invitation_status": ["pending", "accepted", "declined", "cancelled"],"match_status": ["scheduled", "confirmed", "played", "cancelled"],"staff_role": ["owner", "manager"],"team_member_role": ["captain", "player"],"team_member_status": ["active", "left"],"team_status": ["active", "archived"],"venue_status": ["draft", "active", "suspended"]
          }
        }
} as const
