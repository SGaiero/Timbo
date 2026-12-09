# 04 · Flujos de estado

## Reserva (`bookings.status`)

```
                    create_booking()
(hueco libre) ───────────────► pending  (hold 15 min)
                                   │
             confirm_booking()     │        expire_pending_bookings()
             (staff)               │        (cron cada minuto)
                    ┌──────────────┴──────────────┐
                    ▼                             ▼
                confirmed                      expired
                    │                             │
     cancel_booking()│  fin del horario           │ cancela match/desafío
                    ▼                             ▼
                cancelled                     (slot libre)
                    ▲
     pending ───────┘  cancel_booking()
```

- Si `venues.auto_confirm = true`, `create_booking` inserta directo `confirmed`.
- `pending` **bloquea el horario** (entra en el exclusion constraint) hasta que
  vence o se cancela. El hold es de 15 minutos.
- `cancelled` libera el slot de inmediato.
- `completed` / `no_show` se agregan en la fase de operación (post-MVP).
- Regla de negocio sugerida: cancelación del jugador hasta
  `venues.cancellation_hours` antes; después, queda a criterio del complejo.

Invariante: **no hay dos reservas `pending`/`confirmed` superpuestas en la
misma cancha**, garantizado por `bookings_no_overlap`.

## Desafío / matchmaking (`challenges.status`)

```
                 crear desafío
                      │
                      ▼
                   [ open ] ◄──────────── attach_booking_to_challenge()
                    │  │                        (opcional: fija cancha/hora)
      apply_to_challenge()                      
                    │
                    ▼
              [ negotiating ]  ← aceptar/rechazar postulantes
                    │
       respond_application(accept = true)
                    │
                    ▼
                [ matched ] ──► se crea el partido (matches)
                    │
     cancel_challenge() / cancel_booking() / hold vencido
                    ▼
               [ cancelled ]

  open/negotiating ── expires_at ──► [ expired ]
```

Postulaciones (`challenge_applications.status`):

```
pending ──accept──► accepted   (una sola por desafío)
   ├────reject───► rejected
   └────retiro───► withdrawn
```

## Camino A · El equipo ya tiene cancha

1. Capitán A reserva con `create_booking` → `pending` (o `confirmed` si
   auto-confirm).
2. Capitán A crea el desafío (ciudad, franja, `split_cost`).
3. Capitán A vincula la reserva con `attach_booking_to_challenge`.
4. Capitán B ve el desafío, postula con `apply_to_challenge`.
5. Capitán A acepta con `respond_application`:
   - aplicación → `accepted`, resto → `rejected`;
   - desafío → `matched`;
   - se crea `matches` con la reserva.
6. El complejo confirma la reserva → el partido pasa a `confirmed`.
7. Si alguien cancela la reserva, el partido y el desafío se cancelan.

## Camino B · Buscan cancha entre los dos

1. Capitán A publica el desafío **sin** `booking_id` (solo zona y franja).
2. B postula. A elige una cancha/zona y reserva (`create_booking`).
3. A vincula la reserva al desafío y recién entonces acepta a B.
   - El sistema exige reserva vigente antes de aceptar: no se cierra un partido
     sin cancha confirmada.
4. Sigue el circuito del camino A (confirmación del complejo).

## Reglas que el sistema hace cumplir

| Regla | Implementación |
|---|---|
| Una cancha, un horario, una reserva | `EXCLUDE USING gist` + `FOR UPDATE` |
| Un solo capitán por equipo | índice parcial único |
| Un solo dueño por complejo | índice parcial único |
| Un solo desafío por reserva | `challenges.booking_id UNIQUE` |
| Un solo partido por reserva | `matches.booking_id UNIQUE` |
| Un solo postulante aceptado | índice parcial único + `FOR UPDATE` |
| No postularse a sí mismo ni a otro formato | `apply_to_challenge` |
| No aceptar sin cancha | `respond_application` |
| El hold no dura para siempre | `hold_expires_at` + job |

## Diagrama de secuencia (reserva)

```
Jugador          Next (action)         Supabase RPC              DB
   │                   │                    │                    │
   │  elegir slot      │                    │                    │
   ├──────────────────►│  create_booking    │                    │
   │                   ├───────────────────►│  lock court        │
   │                   │                    ├───────────────────►│
   │                   │                    │  validar grilla    │
   │                   │                    │  validar tarifa    │
   │                   │                    │  INSERT booking    │
   │                   │                    │  (EXCLUDE)         │
   │                   │◄───────────────────┤                    │
   │  pending/confirmed│                    │                    │
   │◄──────────────────┤                    │                    │
```

## Errores de negocio esperables (mapear a mensajes)

- `Ese horario ya está reservado` → refrescar slots.
- `El horario no está dentro de la grilla` → elegir otro horario.
- `La cancha está bloqueada` → mostrar motivo al staff.
- `Primero reservá la cancha y vinculala al desafío` → CTA a reservar.
- `El equipo ya se postuló` → estado ya conocido.
