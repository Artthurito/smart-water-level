ALTER TABLE public.sensors
  ADD COLUMN IF NOT EXISTS thingspeak_channel_id text,
  ADD COLUMN IF NOT EXISTS thingspeak_read_key text,
  ADD COLUMN IF NOT EXISTS thingspeak_distance_field smallint NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS thingspeak_temperature_field smallint,
  ADD COLUMN IF NOT EXISTS thingspeak_rainfall_field smallint,
  ADD COLUMN IF NOT EXISTS thingspeak_last_entry_id integer;

ALTER TABLE public.readings
  ADD COLUMN IF NOT EXISTS temperature_c numeric,
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'device',
  ADD COLUMN IF NOT EXISTS external_entry_id integer;

CREATE UNIQUE INDEX IF NOT EXISTS readings_sensor_external_entry_idx
  ON public.readings (sensor_id, external_entry_id)
  WHERE external_entry_id IS NOT NULL;