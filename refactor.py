import os
import re

for i in range(1, 13):
    filename = f"/Users/islam/Bulat/project{i}.html"
    if not os.path.exists(filename):
        continue
    
    with open(filename, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Extract images from slider
    slider_match = re.search(r'<div class="slider-container">(.*?)</div>', content, re.DOTALL)
    images = ""
    if slider_match:
        slider_content = slider_match.group(1)
        # find all <img ...>
        imgs = re.findall(r'<img[^>]+>', slider_content)
        images = "\n            ".join(imgs)
        
    # Extract info content
    info_match = re.search(r'<div class="info">(.*?)</div>', content, re.DOTALL)
    info_content = info_match.group(1) if info_match else "<h1>Описание проекта</h1><p>Информация скоро появится.</p>"
    
    # New template
    new_content = f"""<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Проект №{i} | Булат Архитектор</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>

    <header>
        <div class="logo">БУЛАТ АРХИТЕКТОР</div>
        <div class="nav-links">
            <a href="index.html" class="contact-link">На главную</a>
            <button id="theme-toggle" class="theme-toggle" aria-label="Переключить тему">🌙</button>
        </div>
    </header>

    <main class="project-container">
        <a href="index.html" class="back-btn"><i>&larr;</i> Назад к проектам</a>
        
        <div class="slider-container">
            <button class="arrow prev" onclick="changeSlide(-1)">&#10094;</button>
            <button class="arrow next" onclick="changeSlide(1)">&#10095;</button>

            {images}
        </div>

        <div class="info">
            {info_content}
        </div>
    </main>

    <footer id="footer">
        <a href="tel:+79289434583" class="phone">+7 928 943-45-83</a>
        <p>&copy; 2026 - Булат Архитектор. Все права защищены.</p>
    </footer>

    <script src="script.js"></script>
</body>
</html>"""

    with open(filename, 'w', encoding='utf-8') as f:
        f.write(new_content)

print("Refactored all project files.")
