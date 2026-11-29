---
permalink: /
excerpt: "Yang Luo — M.S. student at SIA, Chinese Academy of Sciences. Research in robot control."
author_profile: true
redirect_from:
  - /about/
  - /about.html
---

{% assign home = site.data.home %}
<section class="intro-section" id="about" aria-label="About me">
  <p class="intro-description">{{ home.intro.description_html }}</p>
</section>

<section class="home-section" id="news" aria-labelledby="news-title">
  <div class="section-heading"><h2 id="news-title">News</h2></div>
  {% for item in home.news %}
  <div class="news-item"><time datetime="{{ item.datetime | escape }}">{{ item.date_label | escape }}</time><p>{{ item.content_html }}</p></div>
  {% endfor %}
</section>

<section class="home-section" id="educations" aria-labelledby="education-title">
  <div class="section-heading"><h2 id="education-title">Education</h2></div>
  <ol class="education-timeline">
    {% for item in home.education %}
    <li class="education-item{% if item.current %} education-item--current{% endif %}">
      <div class="education-date">{{ item.period | escape }}</div>
      <div class="education-details">
        <div class="education-heading"><h3>{{ item.institution | escape }}</h3>{% if item.degree %}<span class="education-degree">{{ item.degree | escape }}</span>{% endif %}</div>
        <p class="education-meta">{% if item.department %}{{ item.department | escape }} · {% endif %}{{ item.location | escape }}</p>
      </div>
    </li>
    {% endfor %}
  </ol>
</section>

<section class="home-section" id="publications" aria-labelledby="publications-title">
  <div class="section-heading"><h2 id="publications-title">Publications</h2></div>
  <div class="publications-section">
  {% for post in site.publications reversed %}
    {% include publication-card.html post=post %}
  {% endfor %}
  </div>
</section>
