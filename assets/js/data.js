// Données des dépôts affichés dans la section « Tous les dépôts ».
// Pour ajouter un projet : ajouter un objet ici (cat = une clé de CATEGORIES).

export const CATEGORIES = {
  all: "Tous",
  nav: "Navigation et SLAM",
  perception: "Perception et IA",
  service: "Robots de service",
  manip: "Manipulation",
  sim: "Simulation et RL",
  hw: "Matériel ros2_control",
  tools: "Fondamentaux et outils",
};

export const REPOS = [
  {
    slug: "Vision_ws", cat: "perception",
    title: "Détection de chute et suivi de personne",
    desc: "Cinq méthodes de détection de chute de 2025 et PV-CLIP en zero-shot, suivi flou avec fusion RPLidar + caméra.",
    tags: ["YOLO", "MediaPipe", "CLIP", "skfuzzy"],
  },
  {
    slug: "fall_robot", cat: "perception",
    title: "Plateforme mobile d'assistance",
    desc: "Robot différentiel sim/réel avec LiDAR, téléopération manette et twist_mux à verrou de sécurité prioritaire.",
    tags: ["ros2_control", "twist_mux", "Gazebo"],
  },
  {
    slug: "Diff_robot_real", cat: "nav",
    title: "Robot différentiel réel",
    desc: "Même modèle en simulation et sur le robot : interface C++ série, firmware Arduino avec PID par roue, odométrie et TF.",
    tags: ["C++", "Arduino", "ros2_control"],
  },
  {
    slug: "Tuto", cat: "nav",
    title: "SLAM 2D et 3D comparés",
    desc: "slam_toolbox + AMCL avec un LiDAR 2D contre RTAB-Map avec un LiDAR 16 canaux, sur le même robot et le même monde.",
    tags: ["slam_toolbox", "RTAB-Map", "AMCL"],
  },
  {
    slug: "refaire", cat: "nav",
    title: "Fusion odométrie + IMU par EKF",
    desc: "robot_localization à 30 Hz en mode 2D, activable au lancement pour comparer les trajectoires avec et sans fusion.",
    tags: ["robot_localization", "EKF", "IMU"],
  },
  {
    slug: "training", cat: "nav",
    title: "Capture the Flag",
    desc: "Nav2 personnalisé, A* et Dijkstra écrits de zéro, arbres de comportement et arrêt de sécurité LiDAR à zones.",
    tags: ["Nav2", "A*", "Behavior Trees"],
  },
  {
    slug: "hospibot", cat: "service", status: "team",
    title: "HospiBot",
    desc: "Robot de guidage hospitalier : SLAM, Nav2, API Flask et interfaces web et mobile. Projet à quatre.",
    tags: ["Nav2", "SLAM", "Flask"],
  },
  {
    slug: "unity_ros2_ws", cat: "service",
    title: "HospiBot dans Unity",
    desc: "Robot simulé dans Unity relié à ROS 2, carte 2D et LiDAR en temps réel dans une interface web à deux modes.",
    tags: ["Unity", "ROS 2", "Flask"],
  },
  {
    slug: "Arm_manipulator-", cat: "manip",
    title: "Bras 6 axes et buste humanoïde",
    desc: "URDF/Xacro, configurations MoveIt 2, contrôleur de trajectoire à 100 Hz et simulation Gazebo.",
    tags: ["MoveIt 2", "URDF", "Gazebo"],
  },
  {
    slug: "RL_LEARNING", cat: "sim",
    title: "Locomotion Go2 par RL",
    desc: "Extension Isaac Lab : PPO RSL-RL, reward shaping et randomisation de domaine, terrains plat et accidenté, puis déploiement sous ROS 2 dans Gazebo.",
    tags: ["Isaac Lab", "PPO", "ROS 2"],
  },
  {
    slug: "Drone", cat: "sim", status: "wip",
    title: "Quadrirotor simulé",
    desc: "Drone type Air 3S avec caméra et IMU, hélices pilotées par ros2_control ou vol confié à PX4 SITL.",
    tags: ["Gazebo", "PX4", "ros2_control"],
  },
  {
    slug: "jga25_hardware", cat: "hw",
    title: "Moteur CC à encodeur",
    desc: "SystemInterface C++ pour un JGA25-370 : consigne de vitesse, encodeur par interruption, PID côté Arduino.",
    tags: ["C++", "PID", "L298N"],
  },
  {
    slug: "servo_moteur", cat: "hw",
    title: "Tête Pan/Tilt",
    desc: "Deux servomoteurs pilotés en position, conversion radians ↔ degrés et filtrage anti-gigue.",
    tags: ["C++", "Servo", "Arduino"],
  },
  {
    slug: "mpu6050_hardware", cat: "hw",
    title: "Centrale inertielle MPU6050",
    desc: "SensorInterface C++ : roulis, tangage et lacet convertis en quaternion, publiés en sensor_msgs/Imu.",
    tags: ["C++", "IMU", "I2C"],
  },
  {
    slug: "battery_hardware", cat: "hw",
    title: "Télémétrie batterie INA226",
    desc: "Tension, courant et puissance exposés à ros2_control et publiés en BatteryState avec alertes de niveau.",
    tags: ["C++", "INA226", "BatteryState"],
  },
  {
    slug: "pca_servo_hardware", cat: "hw",
    title: "N servos sur PCA9685",
    desc: "Interface générique : le nombre de servos est défini dans l'URDF, compatible avec MoveIt 2.",
    tags: ["C++", "PCA9685", "MoveIt 2"],
  },
  {
    slug: "ros2_ws", cat: "tools",
    title: "Fondamentaux et gestion de flotte",
    desc: "Topics, services, actions à quatre stratégies, interfaces personnalisées et supervision d'une flotte de robots.",
    tags: ["Actions", "Services", "Flotte"],
  },
  {
    slug: "ros2_docker_project", cat: "tools",
    title: "ROS 2 Jazzy conteneurisé",
    desc: "Image Docker ROS 2 Jazzy + Gazebo Harmonic avec accélération GPU, affichage X11 et workspace monté.",
    tags: ["Docker", "Jazzy", "Harmonic"],
  },
];

// Libellés courts des boutons de filtre
export const SHORT = {
  all: "Tous", nav: "Navigation", perception: "Perception", service: "Service",
  manip: "Manipulation", sim: "Simulation", hw: "Matériel", tools: "Outils",
};

export const GITHUB = "https://github.com/lacinasidibe114-sudo";
