import os
from PIL import Image, ImageDraw

def create_sprite(filename, color, text):
    img = Image.new('RGBA', (32, 32), color=(0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    draw.rectangle([0, 0, 31, 31], fill=color, outline="black")
    draw.text((10, 10), text, fill="white")
    img.save(filename)

assets_dir = "public/assets"
os.makedirs(assets_dir, exist_ok=True)

create_sprite(f"{assets_dir}/player.png", "blue", "P")
create_sprite(f"{assets_dir}/enemy.png", "red", "E")
create_sprite(f"{assets_dir}/wall.png", "gray", "")
create_sprite(f"{assets_dir}/floor.png", "lightgray", "")
create_sprite(f"{assets_dir}/key.png", "gold", "K")
create_sprite(f"{assets_dir}/exit.png", "green", "X")
create_sprite(f"{assets_dir}/door.png", "brown", "D")
create_sprite(f"{assets_dir}/stun.png", "purple", "S")

print("Created placeholder assets.")
