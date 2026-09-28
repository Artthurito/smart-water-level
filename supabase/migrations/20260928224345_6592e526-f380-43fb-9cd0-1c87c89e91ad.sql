CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sensor_id uuid;
  v_i int;
  v_distance numeric;
  v_level numeric;
  v_rain numeric;
  v_status text;
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email);

  INSERT INTO public.sensors (user_id, name, location, description, mount_height_cm, flood_threshold_mm, api_key_hash, api_key_hint)
  VALUES (
    NEW.id,
    'Sensor Demo',
    'Reservatório simulado',
    'Sensor de demonstração com dados fictícios para visualização dos gráficos.',
    100,
    300,
    encode(digest('demo-' || NEW.id::text, 'sha256'), 'hex'),
    'demo'
  )
  RETURNING id INTO v_sensor_id;

  FOR v_i IN 0..47 LOOP
    v_distance := 30 + 40 * (0.5 + 0.5 * sin(v_i * 0.35)) + (random() * 6 - 3);
    v_level := GREATEST(0, (100 - v_distance) * 10);
    v_rain := CASE WHEN random() < 0.25 THEN round((random() * 8)::numeric, 1) ELSE 0 END;
    v_status := CASE
      WHEN v_level >= 300 THEN 'FLOODED'
      WHEN v_level >= 75 THEN 'WET'
      WHEN v_level > 6 THEN 'SLIGHTLY_WET'
      ELSE 'DRY'
    END;

    INSERT INTO public.readings (sensor_id, distance_cm, water_level_mm, rainfall_mm, status, temperature_c, source, recorded_at)
    VALUES (
      v_sensor_id,
      round(v_distance, 1),
      round(v_level, 1),
      v_rain,
      v_status,
      round((20 + 6 * sin(v_i * 0.26) + random() * 2)::numeric, 1),
      'demo',
      now() - (v_i * interval '30 minutes')
    );
  END LOOP;

  RETURN NEW;
END;
$$;