"""Generate the stills on the RTX 3050 (6 GB): RealVisXL V5 Lightning, fp16, model CPU offload.
usage: gen_stills.py [indices...]   → stills/shot-NN-vK.png (2 seeds per shot)"""
import sys, os, torch
from diffusers import StableDiffusionXLPipeline, DPMSolverMultistepScheduler
from shots import SHOTS, STYLE, NEG

os.makedirs('stills', exist_ok=True)
pipe = StableDiffusionXLPipeline.from_pretrained('SG161222/RealVisXL_V5.0_Lightning', torch_dtype=torch.float16, variant='fp16')
pipe.scheduler = DPMSolverMultistepScheduler.from_config(pipe.scheduler.config, algorithm_type='sde-dpmsolver++', use_karras_sigmas=True)
pipe.enable_model_cpu_offload()
pipe.vae.enable_tiling(); pipe.enable_attention_slicing()

idx = [int(a) for a in sys.argv[1:]] or range(len(SHOTS))
for i in idx:
    ch, _, _, prompt, _ = SHOTS[i]
    for k, seed in list(enumerate((int(os.environ.get('SEED', 1000)) + i * 7, int(os.environ.get('SEED', 1000)) + 4000 + i * 13)))[:int(os.environ.get('TAKES', 2))]:
        out = f'stills/shot-{i:02d}-{os.environ.get("TAG", "v")}{k}.png'
        if os.path.exists(out): continue
        neg = NEG
        if ' man' in prompt and 'woman' not in prompt: neg += ', woman, female, girl, makeup'
        if 'ghost' in prompt.lower() or 'woman in white' in prompt: neg += ', visible face, eyes, makeup, glamour, beautiful, smiling, bindi'
        img = pipe(prompt=f'{prompt}, {STYLE}', negative_prompt=neg, width=768, height=1344,
                   num_inference_steps=6, guidance_scale=1.6, generator=torch.Generator('cpu').manual_seed(seed)).images[0]
        img.save(out); print(out, flush=True)
