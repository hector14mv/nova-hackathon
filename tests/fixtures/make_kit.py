"""Writes a tiny synthetic kit (6 people, all invented) with the real kit's column names.
Usage: python3 tests/fixtures/make_kit.py OUT_DIR   (creates OUT_DIR/csv/*.csv)"""
import csv, pathlib, sys

out = pathlib.Path(sys.argv[1]) / "csv"
out.mkdir(parents=True, exist_ok=True)
RESP = "id,fecha_respuesta,nombre_ficticio,genero,edad_rango,ciudad,comunidad_autonoma,sector,area,rol_actual,seniority,anos_experiencia_total,tipo_empresa,formacion,trayectoria,cambios_recientes,p01_situacion_laboral,p02_situacion_detalle,p03_conexiones_nuevas_3m,p04_con_quien_te_has_conectado,p05_canales,p06_canal_mas_util,p07_comunidades,p08_problemas_comunidades,p09_reto_profesional,p10_objetivos,p11_conexiones_que_buscas,p12_mayor_frustracion,p13_que_has_probado,p14_satisfaccion_red,p15_comodidad_networking,p16_horas_mes_networking,p17_herramienta_ideal,p18_pagaria,p19_acepta_entrevista,p20_usa_ia,p20_detalle,p21_mensajes_ia,p21_detalle,p22_puede_ayudar,p22_tema_mentoria,p23_contratando,p24_mensajes_mes,p25_que_te_hace_contestar,p26_empresas_objetivo,idioma_respuesta".split(",")

people = [
    # id, name, city, role, seniority, seeks, mentor, hiring, targets
    ("R001", "Ana T.", "Valencia", "Enfermera de quirófano", "Intermedio", "Gente de salud digital y software", "Gestión de casos", "No", "Lumora (E003)"),
    ("R002", "Bea M.", "Valencia", "Fundadora de empresa de cuidados", "C-level", "Inversores en salud", "Montar una empresa de cuidados", "No", ""),
    ("R003", "Carla R.", "Valencia", "Talent acquisition manager en software", "Mánager", "Perfiles de producto", "Preparar entrevistas en software", "Sí, ahora mismo", ""),
    ("R004", "Dani P.", "Madrid", "Recruiter en software", "Senior", "Candidatos de software", "Revisar CV", "Sí, en los próximos 6 meses", ""),
    ("R005", "Eva L.", "Valencia", "Analista de datos en salud", "Senior", "Gente de datos clínicos", "Datos clínicos y software de salud", "No", ""),
    ("R006", "Fran G.", "Valencia", "Organizador de meetups de salud", "Senior", "Ponentes de salud digital", "Organizar eventos", "No", ""),
]
with open(out / "respuestas.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, RESP)
    w.writeheader()
    for pid, name, city, role, sen, seeks, mentor, hiring, tg in people:
        row = {k: "" for k in RESP}
        row.update(id=pid, nombre_ficticio=name, edad_rango="25-34", ciudad=city, sector="Salud", area="Salud", rol_actual=role,
                   seniority=sen, anos_experiencia_total="8", tipo_empresa="Gran empresa (250+)", formacion="Grado",
                   p01_situacion_laboral="Empleado/a por cuenta ajena", p10_objetivos="Cambiar de sector;Encontrar mentor/a",
                   p11_conexiones_que_buscas=seeks, p14_satisfaccion_red="2", p15_comodidad_networking="3",
                   p22_puede_ayudar="Mentoría en mi campo;Preparar entrevistas", p22_tema_mentoria=mentor, p23_contratando=hiring,
                   p24_mensajes_mes="1-5", p26_empresas_objetivo=tg, idioma_respuesta="es")
        w.writerow(row)

with open(out / "empresas.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["empresa_id", "nombre", "descripcion", "area", "tamano", "ciudad", "tipo"])
    w.writerow(["E001", "Hospital Norte", "Hospital público", "Salud", "Gran empresa (250+)", "Valencia", "Pública"])
    w.writerow(["E002", "Cuida+", "Empresa de cuidados a domicilio", "Salud", "Pyme (50-250)", "Valencia", "Privada"])
    w.writerow(["E003", "Lumora", "Scale-up de software", "Tecnología", "Pyme (50-250)", "Valencia", "Privada"])

with open(out / "historial_laboral.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["persona_id", "orden", "empresa_id", "empresa", "descripcion", "area", "ciudad", "puesto", "inicio", "fin", "actual"])
    w.writerow(["R001", "1", "E001", "Hospital Norte", "", "Salud", "Valencia", "Enfermera", "2019-01", "", "Sí"])
    w.writerow(["R002", "1", "E002", "Cuida+", "", "Salud", "Valencia", "Fundadora", "2018-01", "", "Sí"])
    w.writerow(["R003", "1", "E003", "Lumora", "", "Tecnología", "Valencia", "Recruiter", "2021-01", "", "Sí"])
    w.writerow(["R004", "1", "E003", "Lumora", "", "Tecnología", "Madrid", "Recruiter", "2022-01", "", "Sí"])
    # R005 overlapped with R001 at E001 (2020-2022) but they never declared it: one hidden tie
    w.writerow(["R005", "1", "E001", "Hospital Norte", "", "Salud", "Valencia", "Analista", "2020-01", "2022-12", "No"])
    w.writerow(["R005", "2", "", "Por cuenta propia", "", "Salud", "Valencia", "Analista freelance", "2023-01", "", "Sí"])

with open(out / "relaciones.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["persona_a", "persona_b", "tipo_relacion", "contexto", "desde", "ultimo_contacto", "cercania", "confianza_para_pedir_ayuda"])
    # R001 -> R002 -> R003 is warm (0.90 x 0.95); R001 -> R004 is direct but cold (0.10)
    w.writerow(["R001", "R002", "Amigos/as o conocidos/as de la ciudad", "Valencia", "2015", "Este mes", "Media", "Sí"])
    w.writerow(["R002", "R003", "Amigos/as o conocidos/as de la ciudad", "Valencia", "2017", "Este mes", "Fuerte", "Sí"])
    w.writerow(["R001", "R004", "Contacto online sin trato", "LinkedIn", "2020", "Hace más de 3 años", "Débil", "No"])
    # event circle "Salud en Valencia": R001 met R006 there, R005 met R006 there, so R001 and R005 share it
    w.writerow(["R001", "R006", "Se conocieron en eventos o comunidades del sector", "Salud en Valencia", "2023", "Hace 6-12 meses", "Débil", "No"])
    w.writerow(["R005", "R006", "Se conocieron en eventos o comunidades del sector", "Salud en Valencia", "2023", "Hace 1-6 meses", "Débil", "Quizá"])
print("fixture written to", out)
