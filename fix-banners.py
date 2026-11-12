import sys, re

with open('src/public/index.html', 'r', encoding='utf-8') as f:
    data = f.read()

# Replace all old slides with the new ones
pattern = r'<div class="promo-carousel-track">.*?<button class="promo-carousel-btn promo-prev"'
new_content = """<div class="promo-carousel-track">
        <!-- Slide 1: Estilo AliExpress Roxo -->
        <div class="promo-slide ali-slide">
          <div class="ali-left">
            <div class="ali-term">Promo Termina: Hoje, 23:59 (BRT)</div>
            <h2 class="ali-title">ATÉ <span>70%</span> OFF <i class="fa-solid fa-circle-chevron-right"></i></h2>
            <div class="ali-coupons">
              <div class="ali-coupon">
                <strong>R$445 off</strong>
                <span>em R$3.900+</span>
                <small>Código: MIX445</small>
              </div>
              <div class="ali-coupon">
                <strong>R$315 off</strong>
                <span>em R$2.500+</span>
                <small>Código: MIX315</small>
              </div>
              <div class="ali-coupon">
                <strong>R$120 off</strong>
                <span>em R$900+</span>
                <small>Código: MIX120</small>
              </div>
            </div>
          </div>
          <div class="ali-right">
            <div class="ali-product-card">
              <img src="https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?w=300&h=300&fit=crop" alt="Produto Oferta" />
              <div class="ali-product-info">
                <span class="ali-frete">Frete Grátis</span>
                <span class="ali-preco">R$ 173,68</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Slide 2: Estilo AliExpress Vermelho -->
        <div class="promo-slide ali-slide red">
          <div class="ali-left">
            <div class="ali-term">Oferta Exclusiva de Aplicativo</div>
            <h2 class="ali-title">SUPER <span>OFERTAS</span> <i class="fa-solid fa-fire"></i></h2>
            <div class="ali-coupons">
              <div class="ali-coupon" style="color: #0f172a;">
                <strong>Frete Grátis</strong>
                <span>P/ Todo o Brasil</span>
                <small>Sem valor mínimo</small>
              </div>
              <div class="ali-coupon" style="color: #0f172a;">
                <strong>R$50 off</strong>
                <span>na Primeira Compra</span>
                <small>Código: BEMVINDO</small>
              </div>
            </div>
          </div>
          <div class="ali-right">
            <div class="ali-product-card" style="transform: rotateZ(-3deg) rotateY(10deg);">
              <img src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300&h=300&fit=crop" alt="Fone de Ouvido" />
              <div class="ali-product-info">
                <span class="ali-frete" style="color:#b91c1c;">Entrega Rápida</span>
                <span class="ali-preco" style="background:#b91c1c;">R$ 89,90</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <button class="promo-carousel-btn promo-prev" """

data = re.sub(pattern, new_content, data, flags=re.DOTALL)

with open('src/public/index.html', 'w', encoding='utf-8') as f:
    f.write(data)
