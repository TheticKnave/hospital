// Hospital — planta: mapa, salas y muebles. Se carga antes de game.js
/* ---------- MAPA ----------
 Cada letra es una celda de 1 x 1 m. Norte arriba (z = renglón, x = columna).
 # muro    + puerta o arco    . pasillo    l recepción y comedor    h habitación    b baño    c almacén y archivo
 q cirugía    u área clínica    o oficina    k servicios    S capilla (cuarto seguro)    d puerta de la capilla
 A armario (para esconderse)    X salida    G guía    R símbolo del ritual    P inicio    E villano */
const MAP=[
"###########################################################################",
"#SSSSSSSSS#hhhh#bb#hhhh#lllllll+...................#qqqqqqq#qqqqqq#qqqqqqq#",
"#SSSSSSSSS#hhhh#bb#hhhh#lllllll+...................#qqqqqqq#qqqqqq#qqqqqqq#",
"#SGSSSSSSS#hhhh+bb+hhhh#lllllll###+#####+######++###qqqqqqq#qqqqqq#qqqqqqq#",
"#SSSSRSSSS#hhhh#bb#hhhh#lllllll#kkkkk#kkkkkk#kkkkkk#qqqqqqq#qqqqqq#qqqqqqq#",
"#SSSSSSSSS#hhhh####hhhh#lllllll#kkkkk#kkkkkk#kkkkkk#qqqqqqq+qqqqqq+qqqqqqq#",
"#SSSSSSSSS#hhhh#cc#hhhh#lllllll#kkkkk#kkkkkk#kkkkkk#qqqqqqq#qqqqqq#qqqqqqq#",
"#SSSSPSSSS#hhhh#cc#hhhh#lllllll+kkkkk#kkkkkk#kkkkkk#qqqqqqq#qqqqqq#qqqqqqq#",
"#SSSSSSSSS#hhhh#cc+hhhh#lllllll#kkkkk#kkkkkk#kkkkkk#qqqqqqq#qqqqqq#qqqqqqq#",
"#SSSSSSSSS#hhhh#cc#hhhh#lllllll#kkkkk#kkkkkA#kkkkkk#qqqqqqq#qqqqqq#qqqqqqq#",
"####dd######++##+###++####++######+#####++#####++#####++######++#####++####",
"#......................+...........................+......................#",
"#......................+...........................+......................#",
"#......................+...........................+......................#",
"##++##############++####...####++########++#####...###++######+######++####",
"#hhhhh#bb#hhhhh#uuuuuuu#...#uuuuuuuuu#uuuuuuuuu#...#qqqqqqq#ooooA#uuuuuuuu#",
"#hhhhh#bb#hhhhh#uuuuuuu#...#uuuuuuuuu#uuuuuuuuu#...#qqqqqqq#ooooA#uuuuuuuu#",
"#hhhhh+bb+hhhhh#uuuuuuu#...#uuuuuuuuu#uuuuuuuuu#...#qqqqqqq#ooooo#uuuuuuuu#",
"#hhhhh#bb#hhhhh#uuuuuuu#...#uuuuuuuuu#uuuuuuuuu#...#qqqqqqq+ooooo#uuuuuuuu#",
"#hhhhh####hhhhh#uuuuuuu#...#uuuuuuuuu#uuuuuuuuu#...#qqqqqqq#ooooo#uuuuuuuu#",
"#hhhhh####hhhhh#uuuuuuu#...#uuuuuuuuu#uuuuuuuuu#...#qqqqqqq#ooooo#uuuuuuuu#",
"#hhhhh####hhhhA#uuuuuuu#...#uuuuuuuuu#uuuuuuuuu#...#qqqqqqq#ooooo#uuuuuuuu#",
"#hhhhh####hhhhh#uuuuuuu#...#uuuuuuuuu#uuuuuuuuA#...#qqqqqqq#ooooo#uuuuuuuu#",
"###########++#####++####...######++########++###...###########+######++####",
"#......................+...........................+......................#",
"#......................+...........................+......................#",
"#......................+...........................+......................#",
"##++##############++####...##+#####+#######++###...###++##########++####+##",
"#hhhhh####hhhhh#ooooooA#...#bbbbb#bbbbb#uuuuuuu#...#uuuuuuu#ooo#uuuuuu#ccc#",
"#hhhhh####hhhhh#ooooooA#...#bbbbb#bbbbb#uuuuuuu#...#uuuuuuu#ooo#uuuuuu#ccc#",
"#hhhhh####hhhhh#ooooooo#...#bbbbb#bbbbb#uuuuuuu#...#uuuuuuu#ooo#uuuuuu#ccc#",
"#hhhhh#bb#hhhhh#ooooooo#...#bbbbb#bbbbb#uuuuuuu#...#uuuuuuu+ooo+uuuuuu#ccc#",
"#hhhhh+bb+hhhhh#ooooooo#...#bbbbb#bbbbb#uuuuuuu#...#uuuuuuu#ooo#uuuuuu#ccc#",
"#hhhhh#bb#hhhhh#ooooooo#...#bbbbb#bbbbb#uuuuuuu#...#uuuuuuu#ooo#uuuuuu#ccc#",
"#hhhhh#bb#hhhhh#ooooooo#...#bbbbb#bbbbb#uuuuuuu#...#uuuuuuu#ooo#uuuuuu#ccc#",
"###########++#####++####...####+#####+####++####...##########+##########+##",
"#......................+...........................+......................#",
"#......................+...........................+......E...............#",
"#......................+...........................+......................#",
"###++######++######++#####lllll#####lllll#####++#####++########+++#########",
"#ooooooo#ooooooo#cccccc#lllllllllllllllllll#uuuuuu#uuuuuu#uuuuuuuuuuuuuuuu#",
"#ooooooo#ooooooo#cccccc#lllllllllllllllllll#uuuuuu#uuuuuu#uuuuuuuuuuuuuuuu#",
"#ooooooo#ooooooo#cccccc#lllllllllllllllllll#uuuuuu#uuuuuu+uuuuuuuuuuuuuuuuX",
"#ooooooo#ooooooo#cccccc#lllllllllllllllllll+uuuuuu#uuuuuu#uuuuuuuuuuuuuuuuX",
"#ooooooo#ooooooo#cccccc#lllllllllllllllllll+uuuuuu#uuuuuu#uuuuuuuuuuuuuuuu#",
"####+#######+####cccccc#lllllllllllllllllll#uuuuuu###+####uuuuuuuuuuuuuuuu#",
"#ooooooo#ooooooo#cccccc#lllllllllllllllllll#uuuuuu#uuuuuu#uuuuuuuuuuuuuuuu#",
"#ooooooo+ooooooo+cccccc#lllllllllllllllllll#uuuuuu#uuuuuu+uuuuuuuuuuuuuuuu#",
"#ooooooo#ooooooo#cccccc#lllllllllllllllllll#uuuuuu#uuuuuu#uuuuuuuuuuuuuuuu#",
"#ooooooo#ooooooo#Accccc#lllllllllllllllllll#Auuuuu#uuuuuu#uuuuuuuuuuuuuuuu#",
"###########################################################################"];
// salas: letrero, x inicial, z inicial, x final, z final. Los letreros de las puertas salen de aquí.
const ROOMS=[
 ['HOSPITALIZACIÓN',1,11,22,13],['HOSPITALIZACIÓN',1,24,22,26],['ADMINISTRACIÓN',1,36,22,38],['CIRUGÍA',52,11,73,13],
 ['IMAGENOLOGÍA',52,24,73,26],['URGENCIAS',52,36,73,38],['CAPILLA',1,1,9,9],['HABITACIÓN 101',11,1,14,9],['BAÑO',16,1,17,4],
 ['ROPERÍA',16,6,17,9],['HABITACIÓN 102',19,1,22,9],['HABITACIÓN 103',1,15,5,22],['BAÑO',7,15,8,18],['HABITACIÓN 104',10,15,14,22],
 ['ENFERMERÍA',16,15,22,22],['HABITACIÓN 105',1,28,5,34],['BAÑO',7,31,8,34],['HABITACIÓN 106',10,28,14,34],['DESCANSO MÉDICO',16,28,22,34],
 ['OFICINA 1',1,40,7,44],['DIRECCIÓN',1,46,7,49],['OFICINA 2',9,40,15,44],['SALA DE JUNTAS',9,46,15,49],['ARCHIVO',17,40,22,49],
 ['RECEPCIÓN',24,40,42,49],['FARMACIA',44,40,49,49],['TRIAGE',51,40,56,44],['CONSULTORIO 2',51,46,56,49],['URGENCIAS',58,40,73,49],
 ['BAÑO MUJERES',28,28,32,34],['BAÑO HOMBRES',34,28,38,34],['CONSULTORIO 1',40,28,46,34],['LABORATORIO',28,15,36,22],
 ['TERAPIA INTENSIVA',38,15,46,22],['COMEDOR',24,1,30,9],['COCINA',32,4,36,9],['LAVANDERÍA',38,4,43,9],['MORGUE',45,4,50,9],
 ['QUIRÓFANO 1',52,1,58,9],['ESTERILIZACIÓN',60,1,65,9],['QUIRÓFANO 2',67,1,73,9],['QUIRÓFANO 3',52,15,58,22],['VESTIDORES',60,15,64,22],
 ['RECUPERACIÓN',66,15,73,22],['RAYOS X',52,28,58,34],['CONTROL',60,28,62,34],['TOMOGRAFÍA',64,28,69,34],['ALMACÉN MÉDICO',71,28,73,34],];
// muebles: ancho, fondo, nombre al revisar. Sin nombre (n) es decoración. alto:1 tapa la vista del villano.
const FURN={
 cama:{w:1,d:2,n:'debajo de la cama'},buro:{w:.55,d:.5,n:'en el buró'},excusado:{w:.45,d:.62,n:'en el excusado'},
 lavabo:{w:.6,d:.45,n:'bajo el lavabo'},estante:{w:1.4,d:.5,n:'en el estante'},cajas:{w:.7,d:.6,n:'entre las cajas'},
 escritorio:{w:1.5,d:.7,n:'en el escritorio'},archivero:{w:.9,d:.55,n:'en el archivero'},
 mostrador:{w:4,d:.8},sillas:{w:2.4,d:.6},banca:{w:2.4,d:.55},altar:{w:2,d:.8},mesa:{w:1.6,d:1},mesajuntas:{w:3,d:1.2},mesalab:{w:4,d:1},
 mampara:{w:1.3,d:.06,alto:1},cortina:{w:2.6,d:.08,alto:1},monitor:{w:.5,d:.5},mesaq:{w:.8,d:2},mesaacero:{w:.9,d:2},
 rayosx:{w:1.3,d:2.2},tomografo:{w:2.2,d:2.8},lavadora:{w:.9,d:.75},estufa:{w:1.4,d:.75},gavetas:{w:3,d:.7,alto:1},entrada:{w:4,d:.15}};
// muebles colocados: tipo, x, z, pared contra la que está (t norte, b sur, l oeste, r este). Un 0 al final lo deja solo de decoración.
const FL=[
 // capilla
 ['altar',5,1,'t'],['banca',2,6,'b'],['banca',7.5,6,'b'],['banca',2,8,'b'],['banca',7.5,8,'b'],
 // habitaciones
 ['cama',11,2,'l'],['buro',11,3.1,'l'],['cama',11,6,'l',0],['cama',22,2,'r'],['buro',22,3.1,'r'],['cama',22,6,'r',0],['cama',1,18,'l'],
 ['buro',1,19.1,'l',0],['cama',14,17,'r'],['buro',14,18.1,'r',0],['cama',1,30,'l'],['buro',1,31.1,'l',0],['cama',14,30,'r'],
 ['buro',14,31.1,'r',0],
 // baños de habitaciones y ropería
 ['excusado',16,1,'t'],['lavabo',17,1,'t',0],['excusado',7,15,'t'],['lavabo',8,15,'t',0],['excusado',7,34,'b'],['lavabo',8,34,'b',0],
 ['estante',16.5,6,'t'],
 // enfermería y descanso médico
 ['mostrador',19,18,'t'],['escritorio',22,16,'r'],['estante',16,20,'l',0],['banca',16,31,'l'],['mesa',19,30.8,'t'],
 // administración
 ['escritorio',1,42,'l'],['archivero',7,41,'r',0],['escritorio',2,49,'b'],['estante',6,49,'b',0],['mesajuntas',12,47.4,'t'],
 ['escritorio',15,42,'r'],['archivero',9,43,'l',0],['archivero',17,41,'l'],['archivero',17,42,'l',0],['archivero',17,43,'l',0],
 ['estante',22,42,'r',0],['estante',22,44,'r',0],['cajas',22,49,'b',0],
 // recepción y farmacia
 ['mostrador',33,42,'t'],['sillas',27,43.5,'t'],['sillas',27,46,'t'],['sillas',39,43.5,'t'],['sillas',39,46,'t'],['entrada',33,49,'b'],
 ['estante',49,41,'r'],['estante',49,43,'r',0],['estante',49,47.5,'r',0],['mesa',46,45,'t'],['cajas',46.5,49,'b',0],
 // urgencias
 ['escritorio',51,42,'l'],['cama',51,48,'l',0],['lavabo',55,49,'b',0],['cama',60,49,'b'],['monitor',61,49,'b'],['cortina',62.4,48.2,'l'],
 ['cama',64,49,'b'],['monitor',65,49,'b'],['cortina',66.4,48.2,'l'],['cama',68,49,'b',0],['monitor',69,49,'b'],['cortina',70.4,48.2,'l'],
 ['cama',72,49,'b',0],['monitor',73,49,'b'],['mostrador',67,42.5,'t'],
 // baños públicos y consultorio 1
 ['mampara',28.15,29.95,'t'],['excusado',28,30.4,'l'],['mampara',28.15,31.75,'t'],['excusado',28,32.2,'l',0],['mampara',28.15,33.5,'t'],
 ['lavabo',32,30,'r',0],['lavabo',32,31.2,'r',0],['mampara',34.15,29.95,'t'],['excusado',34,30.4,'l',0],['mampara',34.15,31.75,'t'],
 ['excusado',34,32.2,'l'],['mampara',34.15,33.5,'t'],['lavabo',38,30,'r',0],['lavabo',38,31.2,'r',0],['escritorio',40,30,'l'],
 ['cama',46,31,'r',0],
 // laboratorio y terapia intensiva
 ['mesalab',32,18.2,'t'],['estante',36,17,'r'],['lavabo',28,20,'l',0],['lavadora',28,16,'l'],['cama',38,16,'l'],['monitor',38,17.1,'l'],
 ['cama',38,20,'l',0],['monitor',38,21.1,'l'],['cama',46,17,'r',0],['monitor',46,18.1,'r'],
 // comedor, cocina, lavandería y morgue
 ['mesa',25.2,2.5,'t'],['mesa',28.2,2.5,'t'],['mesa',25.2,5.5,'t'],['mesa',28.2,5.5,'t'],['estufa',36,5,'r'],['estante',36,7.5,'r'],
 ['lavabo',32,5,'l',0],['lavadora',38,5,'l'],['lavadora',38,6,'l'],['lavadora',38,7,'l'],['cajas',43,5,'r'],['gavetas',50,6,'r'],
 ['mesaacero',45.3,5.5,'t'],['cajas',50,1.5,'r'],
 // cirugía
 ['mesaq',55,4,'t'],['monitor',56.5,3.6,'t'],['estante',52,7,'l'],['mesaq',70,4,'t'],['monitor',71.5,3.6,'t'],['estante',73,7,'r'],
 ['mesaq',55,17.8,'t'],['monitor',56.5,17.4,'t'],['estante',52,20,'l'],['lavadora',61,1,'t'],['lavadora',62,1,'t'],['lavabo',64,1,'t',0],
 ['estante',60,8,'l'],['banca',60,20.2,'l'],['cama',73,17,'r'],['monitor',73,18.1,'r'],['cama',73,20,'r',0],['monitor',73,21.1,'r'],
 ['cama',66,19,'l',0],['monitor',66,20.1,'l'],
 // imagenología
 ['rayosx',55,30.5,'t'],['escritorio',60,29,'l'],['tomografo',67,31,'t'],['estante',73,30,'r'],['cajas',71,32,'l',0],
];
