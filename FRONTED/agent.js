// ============================================
// AI AGENT ROUTER - ENHANCED INTERACTIONS
// ============================================

// Text animation - Character by character slide-in
function animateText(element, text, startDelay = 0, charDelay = 0.05) {
  element.innerHTML = '';
  const chars = text.split('');
  
  chars.forEach((char, index) => {
    const span = document.createElement('span');
    span.className = 'char';
    span.textContent = char === ' ' ? '\u00A0' : char;
    span.style.animationDelay = `${startDelay + (index * charDelay)}s`;
    element.appendChild(span);
  });
}

// Initialize text animations when page loads
window.addEventListener('load', function() {
  // Animate title lines
  const line1 = document.getElementById('title-line-1');
  const line2 = document.getElementById('title-line-2');
  
  // Hide the first line (Welcome to)
  if (line1) {
    line1.style.display = 'none';
  }
  
  // Animate "Agent Router" word-by-word
  if (line2) {
    const titleText = 'Agent Router';
    line2.textContent = '';
    line2.style.display = 'block';
    line2.style.visibility = 'visible';
    line2.style.opacity = '1';
    line2.style.color = '#22c55e';
    
    const titleWords = titleText.split(' ');
    titleWords.forEach((word, index) => {
      const span = document.createElement('span');
      span.textContent = word;
      span.style.opacity = '0';
      span.style.display = 'inline-block';
      span.style.color = '#22c55e';
      span.style.animation = `fadeInUp 0.5s cubic-bezier(0.4, 0, 0.2, 1) ${0.3 + (index * 0.15)}s both`;
      line2.appendChild(span);
      
      if (index < titleWords.length - 1) {
        line2.appendChild(document.createTextNode(' '));
      }
    });
  }
  
  // Animate subtitle word-by-word
  const subtitle = document.getElementById('subtitle-text');
  if (subtitle) {
    const subtitleText = subtitle.textContent;
    subtitle.textContent = '';
    subtitle.style.opacity = '1';
    subtitle.style.color = '#cbd5e1';
    subtitle.style.visibility = 'visible';
    
    const subtitleWords = subtitleText.split(' ');
    subtitleWords.forEach((word, index) => {
      const span = document.createElement('span');
      span.textContent = word;
      span.style.opacity = '0';
      span.style.display = 'inline-block';
      span.style.color = '#cbd5e1';
      span.style.animation = `fadeInUp 0.4s cubic-bezier(0.4, 0, 0.2, 1) ${1.2 + (index * 0.05)}s both`;
      subtitle.appendChild(span);
      
      if (index < subtitleWords.length - 1) {
        subtitle.appendChild(document.createTextNode(' '));
      }
    });
  }
  
  // Create 3D background scene
  init3DBackground();
});

// ============================================
// 3D BACKGROUND WITH THREE.JS
// AI Network World - Multiple AI tool nodes, dynamic connections, dark neon cyberpunk theme
// ============================================
function init3DBackground() {
  const container = document.getElementById('canvas-container');
  if (!container) return;

  // Check if Three.js is available
  if (typeof THREE === 'undefined') {
    console.warn('Three.js not loaded - skipping 3D background');
    document.body.style.visibility = 'visible';
    return;
  }

  // Scene setup with dark fog for depth
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0a0a1a, 0.006);
  
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  // AI Tool Nodes with different shapes and colors
  const aiTools = [
    { name: 'GPT', type: 'brain', color: 0x00ff88, shape: 'sphere' },
    { name: 'Hugging Face', type: 'hub', color: 0xffaa00, shape: 'cube' },
    { name: 'Entropy', type: 'engine', color: 0xff44ff, shape: 'octahedron' },
    { name: 'Plotting', type: 'visual', color: 0x00aaff, shape: 'torus' },
    { name: 'ML Pipeline', type: 'pipeline', color: 0x00ffaa, shape: 'cylinder' },
    { name: 'API', type: 'tool', color: 0xff8844, shape: 'icosahedron' },
    { name: 'Data', type: 'storage', color: 0x8844ff, shape: 'sphere' },
    { name: 'Compute', type: 'resource', color: 0x44ff88, shape: 'cube' }
  ];

  const nodes = [];
  const nodeGeometries = {
    sphere: new THREE.SphereGeometry(1.5, 32, 32),
    cube: new THREE.BoxGeometry(2.5, 2.5, 2.5),
    octahedron: new THREE.OctahedronGeometry(1.8),
    torus: new THREE.TorusGeometry(1.5, 0.5, 16, 100),
    cylinder: new THREE.CylinderGeometry(1.2, 1.2, 3, 32),
    icosahedron: new THREE.IcosahedronGeometry(1.8)
  };

  // Create AI tool nodes
  aiTools.forEach((tool, index) => {
    const geometry = nodeGeometries[tool.shape];
    const material = new THREE.MeshBasicMaterial({
      color: tool.color,
      transparent: true,
      opacity: 0.7,
      wireframe: false
    });

    const mesh = new THREE.Mesh(geometry, material);
    
    // Position nodes in a sphere around center
    const angle = (index / aiTools.length) * Math.PI * 2;
    const radius = 25 + Math.random() * 10;
    mesh.position.set(
      Math.cos(angle) * radius,
      (Math.random() - 0.5) * 20,
      Math.sin(angle) * radius
    );

    // Add glow effect
    const glowGeometry = new THREE.SphereGeometry(2.2, 32, 32);
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: tool.color,
      transparent: true,
      opacity: 0.15,
      blending: THREE.AdditiveBlending
    });
    const glow = new THREE.Mesh(glowGeometry, glowMaterial);
    mesh.add(glow);

    nodes.push({
      mesh: mesh,
      glow: glow,
      tool: tool,
      originalPos: mesh.position.clone(),
      phase: Math.random() * Math.PI * 2,
      speed: 0.3 + Math.random() * 0.3,
      rotationSpeed: (Math.random() - 0.5) * 0.02
    });
    scene.add(mesh);
  });

  // Central AI Core Brain Node
  const coreGeometry = new THREE.SphereGeometry(4, 64, 64);
  const coreMaterial = new THREE.MeshBasicMaterial({
    color: 0x00ffff,
    transparent: true,
    opacity: 0.6,
    wireframe: true
  });
  const coreNode = new THREE.Mesh(coreGeometry, coreMaterial);
  scene.add(coreNode);

  // Core inner glow
  const coreInnerGeometry = new THREE.SphereGeometry(3, 32, 32);
  const coreInnerMaterial = new THREE.MeshBasicMaterial({
    color: 0x00ffff,
    transparent: true,
    opacity: 0.3,
    blending: THREE.AdditiveBlending
  });
  const coreInner = new THREE.Mesh(coreInnerGeometry, coreInnerMaterial);
  coreNode.add(coreInner);

  // Dynamic connections with data flow
  const connections = [];
  const dataPackets = [];

  function createConnection(nodeIndex1, nodeIndex2) {
    const material = new THREE.LineBasicMaterial({
      color: 0x8b5cf6,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending
    });

    const geometry = new THREE.BufferGeometry().setFromPoints([
      nodes[nodeIndex1].mesh.position,
      nodes[nodeIndex2].mesh.position
    ]);
    const line = new THREE.Line(geometry, material);
    
    connections.push({
      mesh: line,
      node1: nodeIndex1,
      node2: nodeIndex2,
      pulsePhase: Math.random() * Math.PI * 2
    });
    scene.add(line);
  }

  // Create initial connections
  for (let i = 0; i < nodes.length; i++) {
    // Connect to core
    const material = new THREE.LineBasicMaterial({
      color: 0x00ffff,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending
    });
    const geometry = new THREE.BufferGeometry().setFromPoints([
      nodes[i].mesh.position,
      coreNode.position
    ]);
    const line = new THREE.Line(geometry, material);
    connections.push({
      mesh: line,
      node1: i,
      node2: -1, // -1 represents core
      pulsePhase: Math.random() * Math.PI * 2
    });
    scene.add(line);

    // Connect to nearby nodes
    for (let j = i + 1; j < nodes.length; j++) {
      const distance = nodes[i].mesh.position.distanceTo(nodes[j].mesh.position);
      if (distance < 35) {
        createConnection(i, j);
      }
    }
  }

  // Create data packets (flowing dots)
  const packetGeometry = new THREE.SphereGeometry(0.3, 16, 16);
  const packetMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending
  });

  for (let i = 0; i < 20; i++) {
    const packet = new THREE.Mesh(packetGeometry, packetMaterial.clone());
    packet.position.set(
      (Math.random() - 0.5) * 60,
      (Math.random() - 0.5) * 40,
      (Math.random() - 0.5) * 30
    );
    
    dataPackets.push({
      mesh: packet,
      targetNode: Math.floor(Math.random() * nodes.length),
      progress: Math.random(),
      speed: 0.3 + Math.random() * 0.4
    });
    scene.add(packet);
  }

  // Entropy visualization (animated waveform)
  const entropyPoints = [];
  const entropyGeometry = new THREE.BufferGeometry();
  const entropyPositions = new Float32Array(100 * 3);
  
  for (let i = 0; i < 100; i++) {
    entropyPositions[i * 3] = (i - 50) * 0.5;
    entropyPositions[i * 3 + 1] = 0;
    entropyPositions[i * 3 + 2] = -30;
  }
  
  entropyGeometry.setAttribute('position', new THREE.BufferAttribute(entropyPositions, 3));
  const entropyMaterial = new THREE.LineBasicMaterial({
    color: 0xff44ff,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending
  });
  const entropyLine = new THREE.Line(entropyGeometry, entropyMaterial);
  scene.add(entropyLine);

  // Camera setup
  camera.position.z = 80;

  // Mouse interaction
  let mouseX = 0;
  let mouseY = 0;
  let hoveredNode = null;
  
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();

  document.addEventListener('mousemove', (event) => {
    mouseX = (event.clientX / window.innerWidth) * 2 - 1;
    mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
    mouse.x = mouseX;
    mouse.y = mouseY;
  });

  // Animation loop
  function animate() {
    requestAnimationFrame(animate);

    const time = Date.now() * 0.001;

    // Camera parallax
    camera.position.x += (mouseX * 10 - camera.position.x) * 0.02;
    camera.position.y += (mouseY * 5 - camera.position.y) * 0.02;
    camera.lookAt(0, 0, 0);

    // Animate AI tool nodes
    nodes.forEach((node) => {
      node.mesh.position.x = node.originalPos.x + Math.sin(time * node.speed + node.phase) * 3;
      node.mesh.position.y = node.originalPos.y + Math.cos(time * node.speed * 0.7 + node.phase) * 2;
      node.mesh.position.z = node.originalPos.z + Math.sin(time * node.speed * 0.5 + node.phase) * 2;
      node.mesh.rotation.x += node.rotationSpeed;
      node.mesh.rotation.y += node.rotationSpeed * 0.7;
      
      // Pulse glow
      node.glow.material.opacity = 0.15 + Math.sin(time * 2 + node.phase) * 0.1;
    });

    // Animate core node
    coreNode.rotation.y += 0.005;
    coreNode.rotation.x += 0.003;
    coreInner.material.opacity = 0.3 + Math.sin(time * 3) * 0.15;

    // Update connections
    connections.forEach((conn) => {
      const pos1 = conn.node2 === -1 ? coreNode.position : nodes[conn.node1].mesh.position;
      const pos2 = conn.node2 === -1 ? nodes[conn.node1].mesh.position : nodes[conn.node2].mesh.position;
      
      const positions = conn.mesh.geometry.attributes.position.array;
      positions[0] = pos1.x;
      positions[1] = pos1.y;
      positions[2] = pos1.z;
      positions[3] = pos2.x;
      positions[4] = pos2.y;
      positions[5] = pos2.z;
      conn.mesh.geometry.attributes.position.needsUpdate = true;
      
      // Pulse effect
      conn.mesh.material.opacity = 0.3 + Math.sin(time * 3 + conn.pulsePhase) * 0.15;
    });

    // Animate data packets
    dataPackets.forEach((packet) => {
      packet.progress += packet.speed * 0.01;
      if (packet.progress > 1) {
        packet.progress = 0;
        packet.targetNode = Math.floor(Math.random() * nodes.length);
      }
      
      const targetPos = nodes[packet.targetNode].mesh.position;
      packet.mesh.position.lerp(targetPos, 0.02);
    });

    // Animate entropy visualization
    const entropyPositions = entropyLine.geometry.attributes.position.array;
    for (let i = 0; i < 100; i++) {
      entropyPositions[i * 3 + 1] = Math.sin(time * 2 + i * 0.1) * 5 + Math.cos(time + i * 0.05) * 3;
    }
    entropyLine.geometry.attributes.position.needsUpdate = true;

    // Raycast for hover effects
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(nodes.map(n => n.mesh));
    
    // Reset all glows
    nodes.forEach(node => {
      node.glow.material.opacity = 0.15;
      node.mesh.scale.setScalar(1);
    });

    // Highlight hovered node
    if (intersects.length > 0) {
      const hoveredMesh = intersects[0].object;
      const hoveredNodeIndex = nodes.findIndex(n => n.mesh === hoveredMesh);
      if (hoveredNodeIndex !== -1) {
        nodes[hoveredNodeIndex].glow.material.opacity = 0.4;
        nodes[hoveredNodeIndex].mesh.scale.setScalar(1.2);
      }
    }

    renderer.render(scene, camera);
  }

  animate();

  // Handle window resize
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

// Tech connection network background
function createConnectionNetwork() {
  const heroSection = document.querySelector('.hero-landing');
  if (!heroSection) return;
  
  // Create SVG for connections
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.style.cssText = `
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 0;
  `;
  
  heroSection.insertBefore(svg, heroSection.firstChild);
  
  // Create nodes
  const nodes = [];
  const nodeCount = 15;
  const width = window.innerWidth;
  const height = window.innerHeight;
  
  for (let i = 0; i < nodeCount; i++) {
    nodes.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.5,
      vy: (Math.random() - 0.5) * 0.5,
      radius: 3 + Math.random() * 3
    });
  }
  
  // Draw connections
  function drawConnections() {
    svg.innerHTML = '';
    
    // Draw lines between nearby nodes
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[j].x - nodes[i].x;
        const dy = nodes[j].y - nodes[i].y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < 300) {
          const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
          line.setAttribute('x1', nodes[i].x);
          line.setAttribute('y1', nodes[i].y);
          line.setAttribute('x2', nodes[j].x);
          line.setAttribute('y2', nodes[j].y);
          line.setAttribute('stroke', 'rgba(34, 197, 94, 0.15)');
          line.setAttribute('stroke-width', '1');
          svg.appendChild(line);
        }
      }
    }
    
    // Draw nodes
    nodes.forEach(node => {
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', node.x);
      circle.setAttribute('cy', node.y);
      circle.setAttribute('r', node.radius);
      circle.setAttribute('fill', 'rgba(34, 197, 94, 0.6)');
      circle.setAttribute('stroke', 'rgba(34, 197, 94, 0.8)');
      circle.setAttribute('stroke-width', '2');
      
      // Add glow effect
      const glow = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      glow.setAttribute('cx', node.x);
      glow.setAttribute('cy', node.y);
      glow.setAttribute('r', node.radius * 2);
      glow.setAttribute('fill', 'rgba(34, 197, 94, 0.1)');
      
      svg.appendChild(glow);
      svg.appendChild(circle);
    });
  }
  
  // Animate nodes
  function animateNodes() {
    nodes.forEach(node => {
      node.x += node.vx;
      node.y += node.vy;
      
      // Bounce off edges
      if (node.x < 0 || node.x > width) node.vx *= -1;
      if (node.y < 0 || node.y > height) node.vy *= -1;
      
      // Keep in bounds
      node.x = Math.max(0, Math.min(width, node.x));
      node.y = Math.max(0, Math.min(height, node.y));
    });
    
    drawConnections();
    requestAnimationFrame(animateNodes);
  }
  
  animateNodes();
  
  // Redraw on resize
  window.addEventListener('resize', () => {
    width = window.innerWidth;
    height = window.innerHeight;
  });
}

// Navbar scroll effect
let lastScroll = 0;
window.addEventListener('scroll', function() {
  const navbar = document.querySelector('.dashboard-navbar');
  const currentScroll = window.pageYOffset;
  
  if (navbar) {
    if (currentScroll > 100) {
      navbar.style.background = 'rgba(10, 14, 26, 0.95)';
      navbar.style.boxShadow = '0 4px 30px rgba(0, 0, 0, 0.5)';
    } else {
      navbar.style.background = 'rgba(10, 14, 26, 0.8)';
      navbar.style.boxShadow = '0 4px 30px rgba(0, 0, 0, 0.3)';
    }
  }
  
  lastScroll = currentScroll;
});

// CTA Button click handler
document.querySelectorAll('.cta-button').forEach(button => {
  button.addEventListener('click', function(e) {
    e.preventDefault();
    
    // Add click animation
    this.style.transform = 'scale(0.95)';
    setTimeout(() => {
      this.style.transform = '';
    }, 150);
    
    // Navigate after delay
    const href = this.getAttribute('href');
    if (href) {
      setTimeout(() => {
        window.location.href = href;
      }, 800);
    }
  });
});

// Panel button interactions
document.querySelectorAll('.panel-btn').forEach(button => {
  button.addEventListener('click', function() {
    const action = this.textContent;
    showNotification(`✨ ${action} feature coming soon!`, 'info');
  });
});

// Project item interactions
document.querySelectorAll('.project-item').forEach(item => {
  item.addEventListener('click', function() {
    const projectName = this.querySelector('.project-name').textContent;
    showNotification(`📂 Opening ${projectName}...`, 'success');
  });
});

// Navigation links
document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', function(e) {
    const href = this.getAttribute('href');
    if (href === '#') {
      e.preventDefault();
      showNotification('📄 Page coming soon!', 'info');
    }
  });
});

// Sign in button
document.querySelectorAll('.nav-action-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    showNotification('🔐 Authentication coming soon!', 'info');
  });
});

// ============================================
// NOTIFICATION SYSTEM
// ============================================
function showNotification(message, type = 'info') {
  // Remove existing notification
  const existing = document.querySelector('.notification');
  if (existing) existing.remove();
  
  // Create notification element
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.textContent = message;
  
  // Style the notification
  const colors = {
    success: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
    info: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
    warning: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
    error: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)'
  };
  
  notification.style.cssText = `
    position: fixed;
    top: 100px;
    right: 30px;
    padding: 16px 24px;
    background: ${colors[type] || colors.info};
    color: white;
    border-radius: 12px;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.4);
    z-index: 10000;
    font-weight: 600;
    font-size: 15px;
    animation: slideInRight 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
    backdrop-filter: blur(10px);
    max-width: 400px;
  `;
  
  // Add animation styles
  if (!document.querySelector('#notification-styles')) {
    const style = document.createElement('style');
    style.id = 'notification-styles';
    style.textContent = `
      @keyframes slideInRight {
        from {
          transform: translateX(400px);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }
      @keyframes slideOutRight {
        from {
          transform: translateX(0);
          opacity: 1;
        }
        to {
          transform: translateX(400px);
          opacity: 0;
        }
      }
    `;
    document.head.appendChild(style);
  }
  
  document.body.appendChild(notification);
  
  // Auto remove after 3 seconds
  setTimeout(() => {
    notification.style.animation = 'slideOutRight 0.5s cubic-bezier(0.4, 0, 0.2, 1)';
    setTimeout(() => notification.remove(), 500);
  }, 3000);
}

// ============================================
// PAGE LOAD ANIMATION
// ============================================
window.addEventListener('load', function() {
  // Removed body opacity flash - content should be visible immediately
});

// ============================================
// PERFORMANCE OPTIMIZATION
// ============================================
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// ============================================
// CONSOLE BRANDING
// ============================================
console.log('%c🚀 Agent Router', 'font-size: 28px; font-weight: bold; color: #22c55e; text-shadow: 0 0 10px rgba(34, 197, 94, 0.5);');
console.log('%cAI-Powered System Builder', 'font-size: 14px; color: #94a3b8;');
console.log('%cBuilt with ❤️ for developers', 'font-size: 12px; color: #64748b;');
