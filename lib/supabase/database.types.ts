
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "alumni": {
                  Row: {
                    "city": string | null,"company": string | null,"consent_at": string,"created_at": string,"degree": string | null,"full_name": string,"grad_year": number,"job_title": string | null,"linkedin_url": string | null,"listed": boolean,"photo_url": string | null,"profile_id": string,"review_note": string | null,"reviewed_at": string | null,"sector": string | null,"show_company": boolean,"show_linkedin": boolean,"show_photo": boolean,"status": Database["public"]['Enums']["alumni_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "city"?: string | null,"company"?: string | null,"consent_at": string,"created_at"?: string,"degree"?: string | null,"full_name": string,"grad_year": number,"job_title"?: string | null,"linkedin_url"?: string | null,"listed"?: boolean,"photo_url"?: string | null,"profile_id": string,"review_note"?: string | null,"reviewed_at"?: string | null,"sector"?: string | null,"show_company"?: boolean,"show_linkedin"?: boolean,"show_photo"?: boolean,"status"?: Database["public"]['Enums']["alumni_status"],"updated_at"?: string
                  }
                  Update: {
                    "city"?: string | null,"company"?: string | null,"consent_at"?: string,"created_at"?: string,"degree"?: string | null,"full_name"?: string,"grad_year"?: number,"job_title"?: string | null,"linkedin_url"?: string | null,"listed"?: boolean,"photo_url"?: string | null,"profile_id"?: string,"review_note"?: string | null,"reviewed_at"?: string | null,"sector"?: string | null,"show_company"?: boolean,"show_linkedin"?: boolean,"show_photo"?: boolean,"status"?: Database["public"]['Enums']["alumni_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "alumni_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"authors": {
                  Row: {
                    "created_at": string,"image_url": string | null,"key": string,"name": string,"profile_id": string | null,"title": string | null,"updated_at": string,"url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"image_url"?: string | null,"key": string,"name": string,"profile_id"?: string | null,"title"?: string | null,"updated_at"?: string,"url"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"image_url"?: string | null,"key"?: string,"name"?: string,"profile_id"?: string | null,"title"?: string | null,"updated_at"?: string,"url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "authors_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"event_door_tokens": {
                  Row: {
                    "created_at": string,"event_uid": string,"token": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"event_uid": string,"token"?: string
                  }
                  Update: {
                    "created_at"?: string,"event_uid"?: string,"token"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_door_tokens_event_uid_fkey"
      columns: ["event_uid"]
isOneToOne: true
      referencedRelation: "event_forms"
      referencedColumns: ["event_uid"]
    }
                  ]
                },"event_forms": {
                  Row: {
                    "access": Database["public"]['Enums']["event_form_access"],"capacity": number | null,"closes_at": string | null,"created_at": string,"event_uid": string,"is_open": boolean,"location": string | null,"questions": NonNullable<Json>,"starts_at": string,"title": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "access"?: Database["public"]['Enums']["event_form_access"],"capacity"?: number | null,"closes_at"?: string | null,"created_at"?: string,"event_uid": string,"is_open"?: boolean,"location"?: string | null,"questions"?: NonNullable<Json>,"starts_at": string,"title": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "access"?: Database["public"]['Enums']["event_form_access"],"capacity"?: number | null,"closes_at"?: string | null,"created_at"?: string,"event_uid"?: string,"is_open"?: boolean,"location"?: string | null,"questions"?: NonNullable<Json>,"starts_at"?: string,"title"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_forms_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"event_media": {
                  Row: {
                    "created_at": string,"event_uid": string,"poster_height": number | null,"poster_path": string | null,"poster_width": number | null,"starts_at": string,"title": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"event_uid": string,"poster_height"?: number | null,"poster_path"?: string | null,"poster_width"?: number | null,"starts_at": string,"title": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"event_uid"?: string,"poster_height"?: number | null,"poster_path"?: string | null,"poster_width"?: number | null,"starts_at"?: string,"title"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_media_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"event_photos": {
                  Row: {
                    "created_at": string,"created_by": string | null,"event_uid": string,"height": number,"id": string,"path": string,"position": number,"width": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"event_uid": string,"height": number,"id"?: string,"path": string,"position"?: number,"width": number
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"event_uid"?: string,"height"?: number,"id"?: string,"path"?: string,"position"?: number,"width"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_photos_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_photos_event_uid_fkey"
      columns: ["event_uid"]
isOneToOne: false
      referencedRelation: "event_media"
      referencedColumns: ["event_uid"]
    }
                  ]
                },"event_registrations": {
                  Row: {
                    "answers": NonNullable<Json>,"cancel_token": string,"cancelled_at": string | null,"checked_in_at": string | null,"checked_in_via": string | null,"class_year": string | null,"confirmation_sent_at": string | null,"consent_at": string | null,"created_at": string,"department": string | null,"email": string | null,"event_uid": string,"full_name": string,"id": string,"pass_code": string,"phone": string | null,"profile_id": string | null,"promoted_at": string | null,"promotion_sent_at": string | null,"queued_at": string,"reminder_sent_at": string | null,"source": Database["public"]['Enums']["registration_source"],"status": Database["public"]['Enums']["registration_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answers"?: NonNullable<Json>,"cancel_token"?: string,"cancelled_at"?: string | null,"checked_in_at"?: string | null,"checked_in_via"?: string | null,"class_year"?: string | null,"confirmation_sent_at"?: string | null,"consent_at"?: string | null,"created_at"?: string,"department"?: string | null,"email"?: string | null,"event_uid": string,"full_name": string,"id"?: string,"pass_code"?: string,"phone"?: string | null,"profile_id"?: string | null,"promoted_at"?: string | null,"promotion_sent_at"?: string | null,"queued_at"?: string,"reminder_sent_at"?: string | null,"source"?: Database["public"]['Enums']["registration_source"],"status": Database["public"]['Enums']["registration_status"],"updated_at"?: string
                  }
                  Update: {
                    "answers"?: NonNullable<Json>,"cancel_token"?: string,"cancelled_at"?: string | null,"checked_in_at"?: string | null,"checked_in_via"?: string | null,"class_year"?: string | null,"confirmation_sent_at"?: string | null,"consent_at"?: string | null,"created_at"?: string,"department"?: string | null,"email"?: string | null,"event_uid"?: string,"full_name"?: string,"id"?: string,"pass_code"?: string,"phone"?: string | null,"profile_id"?: string | null,"promoted_at"?: string | null,"promotion_sent_at"?: string | null,"queued_at"?: string,"reminder_sent_at"?: string | null,"source"?: Database["public"]['Enums']["registration_source"],"status"?: Database["public"]['Enums']["registration_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_registrations_event_uid_fkey"
      columns: ["event_uid"]
isOneToOne: false
      referencedRelation: "event_forms"
      referencedColumns: ["event_uid"]
    },{
      foreignKeyName: "event_registrations_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"glossary_suggestions": {
                  Row: {
                    "contributor_email": string | null,"contributor_name": string | null,"created_at": string,"definition": string,"en": string | null,"example": string,"id": string,"kind": string,"note": string,"related": (string)[],"review_note": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"show_name": boolean,"status": Database["public"]['Enums']["suggestion_status"],"term": string,"term_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "contributor_email"?: string | null,"contributor_name"?: string | null,"created_at"?: string,"definition": string,"en"?: string | null,"example"?: string,"id"?: string,"kind"?: string,"note"?: string,"related"?: (string)[],"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"show_name"?: boolean,"status"?: Database["public"]['Enums']["suggestion_status"],"term": string,"term_id"?: string | null
                  }
                  Update: {
                    "contributor_email"?: string | null,"contributor_name"?: string | null,"created_at"?: string,"definition"?: string,"en"?: string | null,"example"?: string,"id"?: string,"kind"?: string,"note"?: string,"related"?: (string)[],"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"show_name"?: boolean,"status"?: Database["public"]['Enums']["suggestion_status"],"term"?: string,"term_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "glossary_suggestions_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "glossary_suggestions_term_id_fkey"
      columns: ["term_id"]
isOneToOne: false
      referencedRelation: "glossary_terms"
      referencedColumns: ["id"]
    }
                  ]
                },"glossary_terms": {
                  Row: {
                    "contributors": (string)[],"created_at": string,"created_by": string | null,"definition": string,"en": string | null,"example": string,"id": string,"related": (string)[],"slug": string,"status": Database["public"]['Enums']["glossary_status"],"term": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "contributors"?: (string)[],"created_at"?: string,"created_by"?: string | null,"definition": string,"en"?: string | null,"example"?: string,"id"?: string,"related"?: (string)[],"slug": string,"status"?: Database["public"]['Enums']["glossary_status"],"term": string,"updated_at"?: string
                  }
                  Update: {
                    "contributors"?: (string)[],"created_at"?: string,"created_by"?: string | null,"definition"?: string,"en"?: string | null,"example"?: string,"id"?: string,"related"?: (string)[],"slug"?: string,"status"?: Database["public"]['Enums']["glossary_status"],"term"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "glossary_terms_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"members": {
                  Row: {
                    "card_code": string,"class_year": string,"consent_at": string,"created_at": string,"department": string,"full_name": string,"member_no": number | null,"photo_url": string | null,"position_title": string,"profile_id": string,"review_note": string | null,"reviewed_at": string | null,"status": Database["public"]['Enums']["member_status"],"unit": string | null,"updated_at": string,"valid_until": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "card_code"?: string,"class_year": string,"consent_at"?: string,"created_at"?: string,"department": string,"full_name": string,"member_no"?: number | null,"photo_url"?: string | null,"position_title"?: string,"profile_id": string,"review_note"?: string | null,"reviewed_at"?: string | null,"status"?: Database["public"]['Enums']["member_status"],"unit"?: string | null,"updated_at"?: string,"valid_until"?: string | null
                  }
                  Update: {
                    "card_code"?: string,"class_year"?: string,"consent_at"?: string,"created_at"?: string,"department"?: string,"full_name"?: string,"member_no"?: number | null,"photo_url"?: string | null,"position_title"?: string,"profile_id"?: string,"review_note"?: string | null,"reviewed_at"?: string | null,"status"?: Database["public"]['Enums']["member_status"],"unit"?: string | null,"updated_at"?: string,"valid_until"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "members_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"mentors": {
                  Row: {
                    "accepting": boolean,"bio": string,"capacity": number,"company": string | null,"consent_at": string,"created_at": string,"full_name": string,"grad_year": number | null,"is_alumni": boolean,"job_title": string | null,"linkedin_url": string | null,"listed": boolean,"meeting": Database["public"]['Enums']["meeting_pref"],"motivation": string,"photo_url": string | null,"profile_id": string,"review_note": string | null,"reviewed_at": string | null,"sector": string | null,"status": Database["public"]['Enums']["mentor_status"],"topics": (string)[],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepting"?: boolean,"bio"?: string,"capacity"?: number,"company"?: string | null,"consent_at": string,"created_at"?: string,"full_name": string,"grad_year"?: number | null,"is_alumni"?: boolean,"job_title"?: string | null,"linkedin_url"?: string | null,"listed"?: boolean,"meeting"?: Database["public"]['Enums']["meeting_pref"],"motivation"?: string,"photo_url"?: string | null,"profile_id": string,"review_note"?: string | null,"reviewed_at"?: string | null,"sector"?: string | null,"status"?: Database["public"]['Enums']["mentor_status"],"topics"?: (string)[],"updated_at"?: string
                  }
                  Update: {
                    "accepting"?: boolean,"bio"?: string,"capacity"?: number,"company"?: string | null,"consent_at"?: string,"created_at"?: string,"full_name"?: string,"grad_year"?: number | null,"is_alumni"?: boolean,"job_title"?: string | null,"linkedin_url"?: string | null,"listed"?: boolean,"meeting"?: Database["public"]['Enums']["meeting_pref"],"motivation"?: string,"photo_url"?: string | null,"profile_id"?: string,"review_note"?: string | null,"reviewed_at"?: string | null,"sector"?: string | null,"status"?: Database["public"]['Enums']["mentor_status"],"topics"?: (string)[],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mentors_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"mentorship_requests": {
                  Row: {
                    "accepted_at": string | null,"class_year": string | null,"closed_at": string | null,"consent_at": string,"created_at": string,"declined_by": (string)[],"full_name": string,"goals": string,"id": string,"linkedin_url": string | null,"matched_at": string | null,"meeting": Database["public"]['Enums']["meeting_pref"],"mentor_id": string | null,"preferred_mentor_id": string | null,"program": string | null,"status": Database["public"]['Enums']["mentorship_status"],"status_note": string | null,"student_id": string,"topics": (string)[],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"class_year"?: string | null,"closed_at"?: string | null,"consent_at": string,"created_at"?: string,"declined_by"?: (string)[],"full_name": string,"goals": string,"id"?: string,"linkedin_url"?: string | null,"matched_at"?: string | null,"meeting"?: Database["public"]['Enums']["meeting_pref"],"mentor_id"?: string | null,"preferred_mentor_id"?: string | null,"program"?: string | null,"status"?: Database["public"]['Enums']["mentorship_status"],"status_note"?: string | null,"student_id": string,"topics"?: (string)[],"updated_at"?: string
                  }
                  Update: {
                    "accepted_at"?: string | null,"class_year"?: string | null,"closed_at"?: string | null,"consent_at"?: string,"created_at"?: string,"declined_by"?: (string)[],"full_name"?: string,"goals"?: string,"id"?: string,"linkedin_url"?: string | null,"matched_at"?: string | null,"meeting"?: Database["public"]['Enums']["meeting_pref"],"mentor_id"?: string | null,"preferred_mentor_id"?: string | null,"program"?: string | null,"status"?: Database["public"]['Enums']["mentorship_status"],"status_note"?: string | null,"student_id"?: string,"topics"?: (string)[],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mentorship_requests_mentor_id_fkey"
      columns: ["mentor_id"]
isOneToOne: false
      referencedRelation: "mentors"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "mentorship_requests_preferred_mentor_id_fkey"
      columns: ["preferred_mentor_id"]
isOneToOne: false
      referencedRelation: "mentors"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "mentorship_requests_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"opportunities": {
                  Row: {
                    "company": string,"created_at": string,"created_by": string | null,"deadline": string | null,"description": string,"id": string,"location": string | null,"published": boolean,"title": string,"type": Database["public"]['Enums']["opportunity_type"],"updated_at": string,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company": string,"created_at"?: string,"created_by"?: string | null,"deadline"?: string | null,"description"?: string,"id"?: string,"location"?: string | null,"published"?: boolean,"title": string,"type"?: Database["public"]['Enums']["opportunity_type"],"updated_at"?: string,"url": string
                  }
                  Update: {
                    "company"?: string,"created_at"?: string,"created_by"?: string | null,"deadline"?: string | null,"description"?: string,"id"?: string,"location"?: string | null,"published"?: boolean,"title"?: string,"type"?: Database["public"]['Enums']["opportunity_type"],"updated_at"?: string,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "opportunities_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"posts": {
                  Row: {
                    "author_keys": (string)[],"content": string,"cover_url": string | null,"created_at": string,"created_by": string | null,"description": string | null,"id": string,"published_at": string | null,"slug": string,"status": Database["public"]['Enums']["post_status"],"tags": (string)[],"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_keys"?: (string)[],"content"?: string,"cover_url"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"id"?: string,"published_at"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["post_status"],"tags"?: (string)[],"title": string,"updated_at"?: string
                  }
                  Update: {
                    "author_keys"?: (string)[],"content"?: string,"cover_url"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"id"?: string,"published_at"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["post_status"],"tags"?: (string)[],"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "posts_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"created_at": string,"full_name": string | null,"id": string,"role": Database["public"]['Enums']["app_role"] | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"created_at"?: string,"full_name"?: string | null,"id": string,"role"?: Database["public"]['Enums']["app_role"] | null,"updated_at"?: string
                  }
                  Update: {
                    "avatar_url"?: string | null,"created_at"?: string,"full_name"?: string | null,"id"?: string,"role"?: Database["public"]['Enums']["app_role"] | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"project_members": {
                  Row: {
                    "person_key": string,"position": number,"project_id": string,"role": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "person_key": string,"position"?: number,"project_id": string,"role"?: string | null
                  }
                  Update: {
                    "person_key"?: string,"position"?: number,"project_id"?: string,"role"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_members_person_key_fkey"
      columns: ["person_key"]
isOneToOne: false
      referencedRelation: "authors"
      referencedColumns: ["key"]
    },{
      foreignKeyName: "project_members_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"projects": {
                  Row: {
                    "content": string,"cover_url": string | null,"created_at": string,"created_by": string | null,"end_date": string | null,"findings": string,"id": string,"links": NonNullable<Json>,"publish_status": Database["public"]['Enums']["post_status"],"results": NonNullable<Json>,"slug": string,"start_date": string,"status": Database["public"]['Enums']["project_status"],"summary": string,"survey": Json | null,"tags": (string)[],"title": string,"type": Database["public"]['Enums']["project_type"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content"?: string,"cover_url"?: string | null,"created_at"?: string,"created_by"?: string | null,"end_date"?: string | null,"findings"?: string,"id"?: string,"links"?: NonNullable<Json>,"publish_status"?: Database["public"]['Enums']["post_status"],"results"?: NonNullable<Json>,"slug": string,"start_date"?: string,"status"?: Database["public"]['Enums']["project_status"],"summary"?: string,"survey"?: Json | null,"tags"?: (string)[],"title": string,"type"?: Database["public"]['Enums']["project_type"],"updated_at"?: string
                  }
                  Update: {
                    "content"?: string,"cover_url"?: string | null,"created_at"?: string,"created_by"?: string | null,"end_date"?: string | null,"findings"?: string,"id"?: string,"links"?: NonNullable<Json>,"publish_status"?: Database["public"]['Enums']["post_status"],"results"?: NonNullable<Json>,"slug"?: string,"start_date"?: string,"status"?: Database["public"]['Enums']["project_status"],"summary"?: string,"survey"?: Json | null,"tags"?: (string)[],"title"?: string,"type"?: Database["public"]['Enums']["project_type"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "projects_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"site_maintenance": {
                  Row: {
                    "enabled": boolean,"id": boolean,"message": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "enabled"?: boolean,"id"?: boolean,"message"?: string,"title"?: string,"updated_at"?: string
                  }
                  Update: {
                    "enabled"?: boolean,"id"?: boolean,"message"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"site_tickets": {
                  Row: {
                    "active": boolean,"created_at": string,"created_by": string | null,"cta_label": string,"event_at": string | null,"id": string,"kicker": string,"location": string | null,"show_from": string | null,"show_until": string | null,"theme": Database["public"]['Enums']["ticket_theme"],"title": string,"updated_at": string,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"created_by"?: string | null,"cta_label"?: string,"event_at"?: string | null,"id"?: string,"kicker"?: string,"location"?: string | null,"show_from"?: string | null,"show_until"?: string | null,"theme"?: Database["public"]['Enums']["ticket_theme"],"title": string,"updated_at"?: string,"url": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"created_by"?: string | null,"cta_label"?: string,"event_at"?: string | null,"id"?: string,"kicker"?: string,"location"?: string | null,"show_from"?: string | null,"show_until"?: string | null,"theme"?: Database["public"]['Enums']["ticket_theme"],"title"?: string,"updated_at"?: string,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "site_tickets_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_glossary_suggestion":
{ Args: { "p_suggestion_id": string,"p_term": Json }; Returns: string
                           },
"assign_mentor":
{ Args: { "p_mentor_id": string,"p_request_id": string }; Returns: undefined
                           },
"can_edit_project":
{ Args: { "p_project_id": string }; Returns: boolean
                           },
"cancel_mentorship_request":
{ Args: { "p_request_id": string }; Returns: undefined
                           },
"complete_mentorship":
{ Args: { "p_request_id": string }; Returns: undefined
                           },
"current_app_role":
{ Args: Record<PropertyKey, never>; Returns: Database["public"]['Enums']["app_role"]
                           },
"event_register_core":
{ Args: { "p_answers": Json,"p_class_year": string,"p_department": string,"p_email": string,"p_event_uid": string,"p_full_name": string,"p_guest": boolean,"p_phone": string,"p_profile_id": string }; Returns: {
              "already_registered": boolean,"code": string,"registration_id": string,"registration_status": Database["public"]['Enums']["registration_status"]
            }[]
                           },
"event_registration_counts":
{ Args: Record<PropertyKey, never>; Returns: {
              "event_uid": string,"registered": number,"waitlisted": number
            }[]
                           },
"fill_event_waitlist":
{ Args: { "p_event_uid": string }; Returns: undefined
                           },
"is_project_member":
{ Args: { "p_project_id": string }; Returns: boolean
                           },
"is_staff":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"list_public_alumni":
{ Args: Record<PropertyKey, never>; Returns: {
              "city": string,"company": string,"degree": string,"full_name": string,"grad_year": number,"is_mentor": boolean,"job_title": string,"linkedin_url": string,"mentor_available": boolean,"photo_url": string,"profile_id": string,"sector": string
            }[]
                           },
"list_public_mentors":
{ Args: Record<PropertyKey, never>; Returns: {
              "accepting": boolean,"bio": string,"capacity": number,"company": string,"full_name": string,"grad_year": number,"is_alumni": boolean,"job_title": string,"linkedin_url": string,"meeting": Database["public"]['Enums']["meeting_pref"],"open_slots": number,"photo_url": string,"profile_id": string,"sector": string,"topics": (string)[]
            }[]
                           },
"member_term_end":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"mentorship_contacts":
{ Args: Record<PropertyKey, never>; Returns: {
              "mentor_email": string,"request_id": string,"student_email": string
            }[]
                           },
"my_assigned_mentors":
{ Args: Record<PropertyKey, never>; Returns: {
              "bio": string,"company": string,"full_name": string,"job_title": string,"linkedin_url": string,"meeting": Database["public"]['Enums']["meeting_pref"],"photo_url": string,"profile_id": string,"sector": string
            }[]
                           },
"register_for_event":
{ Args: { "p_answers": Json,"p_class_year": string,"p_department": string,"p_event_uid": string,"p_full_name": string,"p_phone": string }; Returns: {
              "already_registered": boolean,"code": string,"registration_id": string,"registration_status": Database["public"]['Enums']["registration_status"]
            }[]
                           },
"register_guest_for_event":
{ Args: { "p_answers": Json,"p_class_year": string,"p_department": string,"p_email": string,"p_event_uid": string,"p_full_name": string,"p_phone": string }; Returns: {
              "already_registered": boolean,"code": string,"registration_id": string,"registration_status": Database["public"]['Enums']["registration_status"]
            }[]
                           },
"reject_mentorship_request":
{ Args: { "p_note": string,"p_request_id": string }; Returns: undefined
                           },
"respond_to_mentorship":
{ Args: { "p_accept": boolean,"p_request_id": string }; Returns: undefined
                           },
"review_mentor":
{ Args: { "p_mentor_id": string,"p_note"?: string,"p_status": Database["public"]['Enums']["mentor_status"] }; Returns: undefined
                           },
"set_project_members":
{ Args: { "p_members": Json,"p_project_id": string }; Returns: undefined
                           },
"unassign_mentor":
{ Args: { "p_request_id": string }; Returns: undefined
                           },
"verify_member_card":
{ Args: { "code": string }; Returns: {
              "full_name": string,"is_valid": boolean,"member_no": number,"photo_url": string,"position_title": string,"unit": string,"valid_until": string
            }[]
                           }
          }
          Enums: {
            "alumni_status": "pending"|"approved"|"rejected"|"inactive","app_role": "admin"|"editor"|"author","event_form_access": "login"|"open","glossary_status": "draft"|"published","meeting_pref": "online"|"yuz-yuze"|"farketmez","member_status": "pending"|"approved"|"rejected"|"inactive","mentor_status": "pending"|"approved"|"rejected"|"inactive","mentorship_status": "pending"|"matched"|"active"|"completed"|"rejected"|"cancelled","opportunity_type": "staj"|"tam-zamanli"|"yari-zamanli"|"proje","post_status": "draft"|"review"|"published"|"archived","project_status": "planlaniyor"|"devam-ediyor"|"yayinda"|"bakimda"|"tamamlandi"|"acik"|"kapali"|"sonuclandi","project_type": "proje"|"anket","registration_source": "form"|"walk_in","registration_status": "registered"|"waitlisted"|"cancelled","suggestion_status": "pending"|"accepted"|"rejected","ticket_theme": "krem"|"lacivert"|"mavi"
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
            "alumni_status": ["pending", "approved", "rejected", "inactive"],"app_role": ["admin", "editor", "author"],"event_form_access": ["login", "open"],"glossary_status": ["draft", "published"],"meeting_pref": ["online", "yuz-yuze", "farketmez"],"member_status": ["pending", "approved", "rejected", "inactive"],"mentor_status": ["pending", "approved", "rejected", "inactive"],"mentorship_status": ["pending", "matched", "active", "completed", "rejected", "cancelled"],"opportunity_type": ["staj", "tam-zamanli", "yari-zamanli", "proje"],"post_status": ["draft", "review", "published", "archived"],"project_status": ["planlaniyor", "devam-ediyor", "yayinda", "bakimda", "tamamlandi", "acik", "kapali", "sonuclandi"],"project_type": ["proje", "anket"],"registration_source": ["form", "walk_in"],"registration_status": ["registered", "waitlisted", "cancelled"],"suggestion_status": ["pending", "accepted", "rejected"],"ticket_theme": ["krem", "lacivert", "mavi"]
          }
        }
} as const
